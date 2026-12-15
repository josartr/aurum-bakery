/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react'
import { getErrorMessage, orderService } from '../services'
import { formatCurrency } from '../utils/formatters'

export const STATUS_LABELS = {
  PENDING_PAYMENT: 'Pendiente de pago',
  PAID: 'Pagado',
  REJECTED: 'Rechazado',
  CANCELLED: 'Anulado',
}

export function formatDate(value) {
  return value ? new Date(value).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '—'
}

/** Ruta protegida: solo usuarios con sesión. El backend filtra por el email del JWT. */
export default function MisPedidos() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    orderService
      .getMyOrders()
      .then(({ data }) => setOrders(data))
      .catch((err) => setError(getErrorMessage(err, 'No pudimos cargar tus pedidos.')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <main className="page">
      <section className="container page-heading">
        <p className="eyebrow">Tu cuenta</p>
        <h1>Mis pedidos</h1>
      </section>
      <section className="container">
        {loading && <p>Cargando pedidos…</p>}
        {error && <p className="form-error">{error}</p>}
        {!loading && !error && orders.length === 0 && <p>Aún no tienes pedidos.</p>}
        {orders.length > 0 && (
          <div className="panel-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Orden</th>
                  <th>Fecha</th>
                  <th>Productos</th>
                  <th>Total</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.buyOrder}>
                    <td>{order.buyOrder}</td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>{order.items.map((item) => `${item.quantity}× ${item.productName}`).join(', ')}</td>
                    <td>{formatCurrency(order.total)}</td>
                    <td><span className={`status-badge status-${order.status.toLowerCase()}`}>{STATUS_LABELS[order.status]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}
