import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../hooks/useCart'
import { getErrorMessage, orderService, redirectToWebpay } from '../services'
import { formatCurrency } from '../utils/formatters'
import MediaImage from './MediaImage'

// Solo para MOSTRAR el total estimado. El backend aplica la misma regla y es quien cobra.
const DELIVERY_FEE = 4500

export default function CartDrawer({ isOpen, onClose, onNavigate }) {
  const { items, subtotal, updateQuantity, removeItem } = useCart()
  const { user, isAuthenticated } = useAuth()
  const [deliveryType, setDeliveryType] = useState('retiro')
  const [customerName, setCustomerName] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [paying, setPaying] = useState(false)

  if (!isOpen) return null

  const deliveryFee = deliveryType === 'despacho' && items.length > 0 ? DELIVERY_FEE : 0
  const total = subtotal + deliveryFee
  // Ítems agregados con el catálogo local (sin backend) tienen id de texto y no se pueden comprar.
  const hasInvalidItems = items.some((item) => !Number.isInteger(item.productId))

  async function handleConfirm(event) {
    event.preventDefault()
    setError('')

    if (!isAuthenticated) {
      setError('Debes iniciar sesión para pagar tu pedido.')
      return
    }
    if (hasInvalidItems) {
      setError('Hay productos que no están sincronizados con el servidor. Quítalos y vuelve a agregarlos desde el catálogo.')
      return
    }

    // Fíjate: NO enviamos precios. Solo qué producto, qué tamaño y cuántos.
    const payload = {
      items: items.map((item) => ({
        productId: item.productId,
        sizeLabel: item.sizeLabel || null,
        option: item.option,
        quantity: item.quantity,
      })),
      deliveryType: deliveryType === 'despacho' ? 'DESPACHO' : 'RETIRO',
      customerName: customerName.trim() || user?.fullName || 'Cliente',
      deliveryAddress: deliveryType === 'despacho' ? deliveryAddress.trim() : null,
      notes: notes.trim() || null,
    }

    setPaying(true)
    try {
      // 1. Backend crea el pedido y la transacción → { buyOrder, total, token, url }
      const { data } = await orderService.checkout(payload)
      // 2. El navegador viaja a Webpay con el token (el carrito se vacía al volver con pago aprobado)
      redirectToWebpay(data.url, data.token)
    } catch (err) {
      setError(getErrorMessage(err, 'No fue posible iniciar el pago.'))
      setPaying(false)
    }
  }

  function goToLogin() {
    onClose()
    onNavigate('login')
  }

  return (
    <div className="drawer-backdrop" role="presentation" onClick={onClose}>
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Bolsa de compra"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cart-drawer-header">
          <div>
            <p className="eyebrow">Selección artesanal</p>
            <h2>Tu bolsa</h2>
          </div>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="Cerrar bolsa">
            ×
          </button>
        </div>

        <div className="cart-drawer-body">
          {items.length === 0 ? (
            <div className="drawer-empty">
              <p>Tu bolsa está vacía.</p>
              <small>Explora nuestras tortas, dulces y panadería de masa madre para armar tu pedido.</small>
              <button
                type="button"
                className="button button-primary"
                onClick={() => {
                  onClose()
                  onNavigate('catalogo')
                }}
              >
                Explorar catálogo
              </button>
            </div>
          ) : (
            <>
              <div className="drawer-items">
                {items.map((item) => (
                  <article className="drawer-item" key={item.key}>
                    <MediaImage src={item.image} alt={item.name} className="drawer-item-img" />
                    <div className="drawer-item-info">
                      <span className="drawer-item-meta">
                        {item.category} · {item.sizeLabel ? `${item.sizeLabel} · ` : ''}{item.option}
                      </span>
                      <h3>{item.name}</h3>
                      <strong className="tabular-price">{formatCurrency(item.unitPrice * item.quantity)}</strong>
                      <div className="drawer-item-actions">
                        <div className="qty-stepper">
                          <button
                            type="button"
                            aria-label={`Disminuir cantidad de ${item.name}`}
                            onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Aumentar cantidad de ${item.name}`}
                            onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="drawer-remove"
                          onClick={() => removeItem(item.key)}
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <form className="drawer-checkout-form" onSubmit={handleConfirm}>
                <div className="form-field">
                  <label htmlFor="drawer-name">Nombre para el pedido</label>
                  <input
                    id="drawer-name"
                    type="text"
                    placeholder={user?.fullName || 'Tu nombre'}
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="drawer-delivery">Modalidad</label>
                  <select
                    id="drawer-delivery"
                    value={deliveryType}
                    onChange={(event) => setDeliveryType(event.target.value)}
                  >
                    <option value="retiro">Retiro en tienda (Sin costo)</option>
                    <option value="despacho">Despacho programado (+{formatCurrency(DELIVERY_FEE)})</option>
                  </select>
                </div>
                {deliveryType === 'despacho' && (
                  <div className="form-field">
                    <label htmlFor="drawer-address">Dirección de despacho</label>
                    <input
                      id="drawer-address"
                      type="text"
                      placeholder="Calle, número y comuna"
                      value={deliveryAddress}
                      onChange={(event) => setDeliveryAddress(event.target.value)}
                      required
                    />
                  </div>
                )}
                <div className="form-field">
                  <label htmlFor="drawer-notes">Nota o dedicatoria (opcional)</label>
                  <input
                    id="drawer-notes"
                    type="text"
                    placeholder="Mensaje breve o preferencia horaria"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                  />
                </div>
                <div className="drawer-summary">
                  <div>
                    <span>Subtotal</span>
                    <span className="tabular-price">{formatCurrency(subtotal)}</span>
                  </div>
                  <div>
                    <span>Entrega</span>
                    <span className="tabular-price">{deliveryFee === 0 ? 'Gratis' : formatCurrency(deliveryFee)}</span>
                  </div>
                  <div className="drawer-total-row">
                    <span>Total</span>
                    <strong className="tabular-price">{formatCurrency(total)}</strong>
                  </div>
                </div>
                {error && <p className="form-error" role="alert">{error}</p>}
                {isAuthenticated ? (
                  <button type="submit" className="button button-primary drawer-full-btn" disabled={paying}>
                    {paying ? 'Conectando con Webpay…' : 'Pagar con Webpay'}
                  </button>
                ) : (
                  <button type="button" className="button button-primary drawer-full-btn" onClick={goToLogin}>
                    Inicia sesión para pagar
                  </button>
                )}
              </form>
            </>
          )}
        </div>
      </aside>
    </div>
  )
}
