import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ProtectedRoute from './ProtectedRoute'

const mockAuth = {
  isAuthenticated: false,
  hasRole: vi.fn(() => false),
}

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockAuth,
}))

function renderWithRoutes(initialPath, roles = null) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/" element={<div>Inicio público</div>} />
        <Route path="/login" element={<div>Pantalla Login</div>} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={roles}>
              <div>Panel Privado</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockAuth.isAuthenticated = false
  mockAuth.hasRole.mockReset()
  mockAuth.hasRole.mockReturnValue(false)
})

describe('Componente ProtectedRoute', () => {
  it('redirige a /login cuando el usuario no está autenticado', () => {
    renderWithRoutes('/admin', ['ADMIN'])
    expect(screen.getByText('Pantalla Login')).toBeInTheDocument()
    expect(screen.queryByText('Panel Privado')).not.toBeInTheDocument()
  })

  it('redirige a / cuando el usuario está autenticado pero no tiene el rol requerido', () => {
    mockAuth.isAuthenticated = true
    mockAuth.hasRole.mockReturnValue(false)

    renderWithRoutes('/admin', ['ADMIN', 'SELLER'])
    expect(screen.getByText('Inicio público')).toBeInTheDocument()
    expect(screen.queryByText('Panel Privado')).not.toBeInTheDocument()
  })

  it('renderiza el contenido protegido cuando el usuario posee el rol permitido', () => {
    mockAuth.isAuthenticated = true
    mockAuth.hasRole.mockReturnValue(true)

    renderWithRoutes('/admin', ['ADMIN', 'SELLER'])
    expect(screen.getByText('Panel Privado')).toBeInTheDocument()
  })
})
