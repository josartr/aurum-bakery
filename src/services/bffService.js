import api from './api'

export const bffService = {
  // Una sola llamada trae productos + categorías (el BFF agrega por nosotros)
  getCatalogView() {
    return api.get('/bff/catalog-view')
  },

  // Solo ADMIN: combina usuarios, productos y mensajes en paralelo en el backend
  getAdminDashboard() {
    return api.get('/bff/admin-dashboard')
  },
}

export default bffService
