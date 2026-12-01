import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Guardia de rutas del frontend.
 * - Sin sesión → al login (recordando a dónde quería ir).
 * - Con sesión pero sin el rol requerido → al inicio.
 *
 * Importante: esto es experiencia de usuario. La seguridad REAL está en el backend
 * (@PreAuthorize / SecurityConfig): aunque alguien fuerce la URL, la API responde 403.
 */
export default function ProtectedRoute({ children, roles = null }) {
  const { isAuthenticated, hasRole } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (roles && !hasRole(...roles)) {
    return <Navigate to="/" replace />
  }

  return children
}
