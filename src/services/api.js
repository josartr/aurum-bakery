import axios from 'axios'

// Todas las rutas del backend están versionadas: /api/v1/...
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1'

export const TOKEN_KEY = 'token'
export const REFRESH_TOKEN_KEY = 'refreshToken'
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

let pendingRefresh = null

function forceLogout() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  // Avisa al AuthContext para que limpie también su estado en memoria.
  window.dispatchEvent(new Event('auth:logout'))

  // La app usa HashRouter: la ruta real vive después del "#".
  if (window.location.hash !== '#/login') {
    window.location.hash = '#/login'
  }
}

// 2) Interceptor de RESPONSE: si el backend responde 401 (token vencido),
//    intenta renovar el JWT usando el refreshToken una vez antes de cerrar sesión.
//    Un 403 NO cierra sesión: significa "estás logueado, pero tu rol no alcanza".
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status
    const originalRequest = error?.config
    const requestUrl = originalRequest?.url || ''
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/refresh')

    if (status === 401 && !isAuthEndpoint && originalRequest && !originalRequest._retried) {
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)

      if (storedRefreshToken) {
        originalRequest._retried = true
        try {
          if (!pendingRefresh) {
            pendingRefresh = axios
              .post(`${baseURL}/auth/refresh`, { refreshToken: storedRefreshToken })
              .then(({ data }) => {
                if (data?.token) {
                  localStorage.setItem(TOKEN_KEY, data.token)
                }
                if (data?.refreshToken) {
                  localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
                }
                window.dispatchEvent(new CustomEvent('auth:refreshed', { detail: data }))
                return data.token
              })
              .finally(() => {
                pendingRefresh = null
              })
          }

          const newToken = await pendingRefresh
          if (newToken) {
            originalRequest.headers = originalRequest.headers || {}
            originalRequest.headers.Authorization = `Bearer ${newToken}`
            return api(originalRequest)
          }
        } catch {
          forceLogout()
          return Promise.reject(error)
        }
      }

      if (localStorage.getItem(TOKEN_KEY)) {
        forceLogout()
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
