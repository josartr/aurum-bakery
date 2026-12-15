import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import LoginPage from './LoginPage'
import { authService } from '../services'

const loginMock = vi.fn()

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: loginMock }),
}))

vi.mock('../services', () => ({
  authService: { login: vi.fn() },
  getErrorMessage: (err, fallback) => err?.response?.data?.message || fallback,
}))

beforeEach(() => {
  loginMock.mockReset()
  authService.login.mockReset()
})

describe('Página de Login', () => {
  it('muestra errores de validación JS por campo cuando los datos son inválidos', () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Ingresar/i }))

    expect(screen.getByText(/Ingresa un correo electrónico válido/i)).toBeInTheDocument()
    expect(screen.getByText(/Ingresa tu contraseña/i)).toBeInTheDocument()
    expect(authService.login).not.toHaveBeenCalled()
  })

  it('envía credenciales válidas y delega la sesión a AuthContext.login', async () => {
    const authPayload = { token: 'jwt-123', refreshToken: 'ref-123', email: 'admin@tienda.cl', role: 'ADMIN', fullName: 'Admin' }
    authService.login.mockResolvedValue(authPayload)

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), { target: { value: 'admin@tienda.cl' } })
    fireEvent.change(screen.getByLabelText(/Contraseña/i), { target: { value: 'admin123' } })
    fireEvent.click(screen.getByRole('button', { name: /Ingresar/i }))

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({ email: 'admin@tienda.cl', password: 'admin123' })
      expect(loginMock).toHaveBeenCalledWith(authPayload, '/')
    })
  })

  it('muestra el mensaje de error del backend cuando las credenciales son incorrectas', async () => {
    authService.login.mockRejectedValue({ response: { data: { message: 'Credenciales inválidas' } } })

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), { target: { value: 'admin@tienda.cl' } })
    fireEvent.change(screen.getByLabelText(/Contraseña/i), { target: { value: 'mala' } })
    fireEvent.click(screen.getByRole('button', { name: /Ingresar/i }))

    expect(await screen.findByText(/Credenciales inválidas/i)).toBeInTheDocument()
  })
})
