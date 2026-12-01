import axios from 'axios'

// Todas las rutas del backend están versionadas: /api/v1/...
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

export const TOKEN_KEY = 'token'
export const USER_KEY = 'user'

/**
 * Instancia única de axios para toda la app.
 * Centralizar aquí la URL base y los interceptores evita repetir
 * el header Authorization en cada servicio.
 */
export const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 1) Interceptor de REQUEST: antes de salir cada petición, si hay token se agrega
//    el header "Authorization: Bearer <JWT>" que lee el JwtAuthFilter del backend.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY)

    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => Promise.reject(error),
)

// 2) Interceptor de RESPONSE: si el backend responde 401 (sin token o token vencido)
//    se cierra la sesión y se envía al login.
//    Un 403 NO cierra sesión: significa "estás logueado, pero tu rol no alcanza".
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const hadToken = Boolean(localStorage.getItem(TOKEN_KEY))

    if (status === 401 && hadToken) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      // Avisa al AuthContext para que limpie también su estado en memoria.
      window.dispatchEvent(new Event('auth:logout'))

      // La app usa HashRouter: la ruta real vive después del "#".
      if (window.location.hash !== '#/login') {
        window.location.hash = '#/login'
      }
    }

    return Promise.reject(error)
  },
)

/** Extrae un mensaje legible desde el ErrorResponse del backend. */
export function getErrorMessage(error, fallback = 'Ocurrió un error inesperado.') {
  if (!error?.response) {
    return 'No hay conexión con el servidor. Verifica que el backend esté encendido.'
  }
  return error.response.data?.message || fallback
}

export default api
