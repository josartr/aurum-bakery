import api from './api'

export const orderService = {
  /** Crea el pedido y obtiene { buyOrder, total, token, url } de Webpay. */
  checkout(payload) {
    return api.post('/orders/checkout', payload)
  },

  getMyOrders() {
    return api.get('/orders/my')
  },

  getByBuyOrder(buyOrder) {
    return api.get(`/orders/${encodeURIComponent(buyOrder)}`)
  },

  /** Solo ADMIN y SELLER */
  getAll() {
    return api.get('/orders')
  },
}

/**
 * Webpay exige que el NAVEGADOR envíe el token con un formulario POST
 * (no sirve axios: el usuario debe salir de nuestra página hacia Transbank).
 */
export function redirectToWebpay(url, token) {
  const form = document.createElement('form')
  form.method = 'POST'
  form.action = url

  const input = document.createElement('input')
  input.type = 'hidden'
  input.name = 'token_ws'
  input.value = token

  form.appendChild(input)
  document.body.appendChild(form)
  form.submit()
}

export default orderService
