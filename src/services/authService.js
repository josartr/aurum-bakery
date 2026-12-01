import api from './api'

/**
 * Llamadas HTTP de autenticación. Solo habla con el backend;
 * guardar la sesión es responsabilidad del AuthContext.
 */
export const authService = {
  async login(credentials) {
    const { data } = await api.post('/auth/login', credentials)
    return data // { token, email, role, fullName, _links }
  },

  async register(payload) {
    const { data } = await api.post('/auth/register', payload)
    return data // el registro también devuelve un JWT: el usuario queda logueado
  },
}

export default authService
