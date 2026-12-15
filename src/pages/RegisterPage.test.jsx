import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import RegisterPage from './RegisterPage'
import { authService } from '../services'

const loginMock = vi.fn()

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: loginMock }),
}))

vi.mock('../services', () => ({
  authService: { register: vi.fn() },
  getErrorMessage: (err, fallback) => err?.response?.data?.message || fallback,
}))

beforeEach(() => {
  loginMock.mockReset()
  authService.register.mockReset()
})

describe('Página de Registro', () => {
  it('valida nombre, correo, largo de contraseña y confirmación antes de llamar a la API', () => {
    render(<RegisterPage />)

    fireEvent.change(screen.getByLabelText(/Nombre completo/i), { target: { value: 'A' } })
    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), { target: { value: 'correo-invalido' } })
    fireEvent.change(screen.getByLabelText(/^Contraseña$/i), { target: { value: '1234' } })
    fireEvent.change(screen.getByLabelText(/Confirmar contraseña/i), { target: { value: '5678' } })
    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta/i }))

    expect(screen.getByText(/mínimo 2 caracteres/i)).toBeInTheDocument()
    expect(screen.getByText(/correo electrónico válido/i)).toBeInTheDocument()
    expect(screen.getByText(/al menos 8 caracteres/i)).toBeInTheDocument()
    expect(screen.getByText(/Las contraseñas no coinciden/i)).toBeInTheDocument()
    expect(authService.register).not.toHaveBeenCalled()
  })

  it('registra correctamente un cliente y guarda sesión en AuthContext', async () => {
    const response = { token: 'jwt-new', refreshToken: 'ref-new', email: 'sofia@aurum.cl', role: 'CLIENT', fullName: 'Sofía Pérez' }
    authService.register.mockResolvedValue(response)

    render(<RegisterPage />)

    fireEvent.change(screen.getByLabelText(/Nombre completo/i), { target: { value: 'Sofía Pérez' } })
    fireEvent.change(screen.getByLabelText(/Correo electrónico/i), { target: { value: 'sofia@aurum.cl' } })
    fireEvent.change(screen.getByLabelText(/^Contraseña$/i), { target: { value: 'claveSegura1' } })
    fireEvent.change(screen.getByLabelText(/Confirmar contraseña/i), { target: { value: 'claveSegura1' } })
    fireEvent.click(screen.getByRole('button', { name: /Crear cuenta/i }))

    await waitFor(() => {
      expect(authService.register).toHaveBeenCalledWith({
        fullName: 'Sofía Pérez',
        email: 'sofia@aurum.cl',
        password: 'claveSegura1',
      })
      expect(loginMock).toHaveBeenCalledWith(response, '/catalogo')
    })
  })
})
