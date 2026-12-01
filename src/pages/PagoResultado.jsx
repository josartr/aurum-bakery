import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../hooks/useCart'
import { getErrorMessage, orderService } from '../services'
import { formatCurrency } from '../utils/formatters'

const MESSAGES = {
  PAID: { eyebrow: 'Pago aprobado', title: '¡Gracias por tu compra!', text: 'Tu pedido fue pagado con Webpay y ya está en preparación.' },
  REJECTED: { eyebrow: 'Pago rechazado', title: 'Webpay rechazó la transacción', text: 'No se realizó ningún cargo. Puedes intentarlo nuevamente desde tu bolsa.' },
  CANCELLED: { eyebrow: 'Pago anulado', title: 'Anulaste el pago', text: 'Tu bolsa sigue guardada por si quieres retomarlo.' },
  ERROR: { eyebrow: 'Error', title: 'No pudimos confirmar el pago', text: 'Si se realizó un cargo, contáctanos indicando tu orden de compra.' },
}

/**
 * Página a la que el backend redirige después de Webpay:
 * #/pago/resultado?status=PAID&buyOrder=AUR-...
 */
export default function PagoResultado({ onNavigate }) {
  const { search } = useLocation()
  const { isAuthenticated } = useAuth()
  const { clearCart } = useCart()
  const params = new URLSearchParams(search)
  const status = params.get('status') || 'ERROR'
  const buyOrder = params.get('buyOrder')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (status === 'PAID') clearCart()
  }, [status, clearCart])

  useEffect(() => {
    if (!buyOrder || !isAuthenticated) return
    // GET /api/v1/orders/{buyOrder}: el backend verifica que el pedido sea del usuario del token
    orderService
      .getByBuyOrder(buyOrder)
      .then(({ data }) => setOrder(data))
      .catch((err) => setError(getErrorMessage(err, 'No pudimos cargar el detalle del pedido.')))
  }, [buyOrder, isAuthenticated])

  const message = MESSAGES[status] || MESSAGES.ERROR

  return (
    <main className="page">
      <section className="container" style={{ maxWidth: 640 }}>
        <div className="page-heading">
          <p className="eyebrow">{message.eyebrow}</p>
          <h1>{message.title}</h1>
          <p>{message.text}</p>
        </div>

        <div className="panel-card">
          {buyOrder && (
            <p>
              Orden de compra: <strong>{buyOrder}</strong>
            </p>
          )}
          {error && <p className="form-error">{error}</p>}
          {order && (
            <>
              <ul className="drawer-receipt-items">
                {order.items.map((item, index) => (
                  <li key={`${item.productId}-${index}`}>
                    <span>
                      {item.quantity} × {item.productName}
                      {item.sizeLabel ? ` (${item.sizeLabel})` : ''}
                    </span>
                    <strong>{formatCurrency(item.lineTotal)}</strong>
                  </li>
                ))}
              </ul>
              <p>Entrega: {order.deliveryType === 'DESPACHO' ? `Despacho · ${order.deliveryAddress}` : 'Retiro en tienda'}</p>
              <p>
                Total: <strong>{formatCurrency(order.total)}</strong>
                {order.cardLastDigits && ` · Tarjeta terminada en ${order.cardLastDigits}`}
              </p>
            </>
          )}
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '1rem' }}>
            <button className="button button-primary" onClick={() => onNavigate('catalogo')}>
              Volver al catálogo
            </button>
            {isAuthenticated && (
              <button className="button button-secondary" onClick={() => onNavigate('pedidos')}>
                Ver mis pedidos
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}
