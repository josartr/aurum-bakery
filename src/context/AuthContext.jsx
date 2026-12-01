import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { TOKEN_KEY, USER_KEY } from '../services/api'

const AuthContext = createContext(null)

/**
 * Lee el payload de un JWT (la parte del medio, en Base64URL).
 * OJO: esto NO verifica la firma; solo el backend puede hacerlo con su secreto.
 * En el frontend lo usamos para saber el rol y la fecha de expiración (exp).
 */
export function decodeToken(token) {
  try {
    const payload = token.split('.')[1]
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join(''),
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

/** exp viene en segundos desde 1970; Date.now() en milisegundos. */
export function isTokenExpired(token) {
  const claims = token ? decodeToken(token) : null
  return !claims?.exp || claims.exp * 1000 <= Date.now()
}

/** Recupera la sesión guardada SOLO si el token sigue vigente. */
function readStoredSession() {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token || isTokenExpired(token)) {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    return { token: '', user: null }
  }
  try {
    return { token, user: JSON.parse(localStorage.getItem(USER_KEY) || 'null') }
  } catch {
    return { token, user: null }
  }
}

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  // useState con función: se ejecuta una sola vez al cargar (también al recargar con F5),
  // por eso la sesión persiste entre recargas.
  const [session, setSession] = useState(readStoredSession)
  const { token, user } = session

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setSession({ token: '', user: null })
  }, [])

  const logout = useCallback(() => {
    clearSession()
    navigate('/login', { replace: true })
  }, [clearSession, navigate])

  // El interceptor de axios emite 'auth:logout' cuando el backend responde 401.
  useEffect(() => {
    window.addEventListener('auth:logout', clearSession)
    return () => window.removeEventListener('auth:logout', clearSession)
  }, [clearSession])

  // Cierre automático cuando el token expira, aunque el usuario no haga nada.
  useEffect(() => {
    const exp = token ? decodeToken(token)?.exp : null
    if (!exp) return undefined
    const msLeft = exp * 1000 - Date.now()
    const timer = window.setTimeout(logout, Math.max(0, msLeft))
    return () => window.clearTimeout(timer)
  }, [token, logout])

  /**
   * Recibe la respuesta del backend ({ token, email, role, fullName }),
   * persiste la sesión y redirige según el rol.
   */
  const login = useCallback(
    (authResponse, redirectTo = '/') => {
      const nextToken = authResponse?.token
      if (!nextToken) return

      // El rol se toma del token firmado por el backend (no de un dato editable a mano).
      const claims = decodeToken(nextToken)
      const nextUser = {
        email: authResponse.email,
        fullName: authResponse.fullName,
        role: claims?.role || authResponse.role,
      }

      localStorage.setItem(TOKEN_KEY, nextToken)
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
      setSession({ token: nextToken, user: nextUser })

      const isStaff = nextUser.role === 'ADMIN' || nextUser.role === 'SELLER'
      navigate(isStaff ? '/admin' : redirectTo, { replace: true })
    },
    [navigate],
  )

  const role = token ? decodeToken(token)?.role || user?.role || null : null
  const isAuthenticated = Boolean(token && user)

  const value = useMemo(
    () => ({
      user,
      token,
      role,
      isAuthenticated,
      /** hasRole('ADMIN', 'SELLER') → true si el usuario tiene alguno de esos roles */
      hasRole: (...roles) => isAuthenticated && roles.includes(role),
      login,
      logout,
    }),
    [user, token, role, isAuthenticated, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Valor por defecto cuando un componente se renderiza fuera del provider (ej. tests unitarios).
const anonymousAuth = {
  user: null,
  token: '',
  role: null,
  isAuthenticated: false,
  hasRole: () => false,
  login: () => {},
  logout: () => {},
}

export function useAuth() {
  return useContext(AuthContext) || anonymousAuth
}

export default AuthContext
