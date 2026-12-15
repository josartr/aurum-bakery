import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, beforeEach } from 'vitest'
import { AuthProvider, decodeToken, isTokenExpired, useAuth } from './AuthContext'
import { REFRESH_TOKEN_KEY, TOKEN_KEY, USER_KEY } from '../services/api'

function createFakeJwt(payload) {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = btoa(JSON.stringify(payload))
  return `${header}.${body}.signature`
}

function AuthConsumer() {
  const { isAuthenticated, user, role, hasRole, login, logout } = useAuth()
  return (
    <div>
      <span data-testid="auth-status">{isAuthenticated ? 'autenticado' : 'anonimo'}</span>
      <span data-testid="auth-role">{role || 'ninguno'}</span>
      <span data-testid="auth-name">{user?.fullName || ''}</span>
      <span data-testid="auth-admin">{hasRole('ADMIN') ? 'es-admin' : 'no-admin'}</span>
      <button
        type="button"
        onClick={() =>
          login({
            token: createFakeJwt({
              sub: 'admin@tienda.cl',
              role: 'ADMIN',
              exp: Math.floor(Date.now() / 1000) + 3600,
            }),
            refreshToken: createFakeJwt({
              sub: 'admin@tienda.cl',
              type: 'refresh',
              exp: Math.floor(Date.now() / 1000) + 7200,
            }),
            email: 'admin@tienda.cl',
            role: 'ADMIN',
            fullName: 'Admin Aurum',
          })
        }
      >
        Simular Login
      </button>
      <button type="button" onClick={logout}>
        Simular Logout
      </button>
    </div>
  )
}

beforeEach(() => {
  localStorage.clear()
})

describe('AuthContext y utilidades JWT', () => {
  it('decodifica claims y detecta expiración de JWT', () => {
    const validJwt = createFakeJwt({ sub: 'a@b.cl', role: 'CLIENT', exp: Math.floor(Date.now() / 1000) + 3600 })
    const expiredJwt = createFakeJwt({ sub: 'a@b.cl', role: 'CLIENT', exp: Math.floor(Date.now() / 1000) - 10 })

    expect(decodeToken(validJwt)?.role).toBe('CLIENT')
    expect(isTokenExpired(validJwt)).toBe(false)
    expect(isTokenExpired(expiredJwt)).toBe(true)
  })

  it('persiste sesión, refreshToken y rol en localStorage y limpia al hacer logout', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <AuthConsumer />
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('auth-status')).toHaveTextContent('anonimo')

    fireEvent.click(screen.getByRole('button', { name: /Simular Login/i }))

    expect(screen.getByTestId('auth-status')).toHaveTextContent('autenticado')
    expect(screen.getByTestId('auth-role')).toHaveTextContent('ADMIN')
    expect(screen.getByTestId('auth-admin')).toHaveTextContent('es-admin')
    expect(localStorage.getItem(TOKEN_KEY)).toBeTruthy()
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeTruthy()
    expect(localStorage.getItem(USER_KEY)).toContain('Admin Aurum')

    fireEvent.click(screen.getByRole('button', { name: /Simular Logout/i }))

    expect(screen.getByTestId('auth-status')).toHaveTextContent('anonimo')
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull()
  })

  it('restaura una sesión vigente desde localStorage al recargar', () => {
    const validJwt = createFakeJwt({ sub: 'cliente@aurum.cl', role: 'CLIENT', exp: Math.floor(Date.now() / 1000) + 3600 })
    localStorage.setItem(TOKEN_KEY, validJwt)
    localStorage.setItem(USER_KEY, JSON.stringify({ email: 'cliente@aurum.cl', fullName: 'Cliente', role: 'CLIENT' }))

    render(
      <MemoryRouter>
        <AuthProvider>
          <AuthConsumer />
        </AuthProvider>
      </MemoryRouter>,
    )

    expect(screen.getByTestId('auth-status')).toHaveTextContent('autenticado')
    expect(screen.getByTestId('auth-role')).toHaveTextContent('CLIENT')
  })
})
