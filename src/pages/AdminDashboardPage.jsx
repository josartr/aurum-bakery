import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { bffService, contactService, getErrorMessage, orderService, productService } from '../services'
import { formatCurrency } from '../utils/formatters'
import { STATUS_LABELS, formatDate } from './MisPedidos'

const CATEGORIES = ['Tortas', 'Bollería', 'Pasteles', 'Galletas', 'Panadería', 'Brunch']

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  stock: '',
  category: 'Tortas',
  imageUrl: '',
}

/**
 * Panel interno con vistas distintas según el rol (restricción en el FRONTEND):
 * - ADMIN:  métricas, CRUD de productos, mensajes de contacto y órdenes.
 * - SELLER: solo lectura de productos y órdenes (como piden las instrucciones).
 * El backend aplica las mismas reglas: si un SELLER intenta un POST /products recibe 403.
 */
export default function AdminDashboardPage() {
  const { user, role, logout } = useAuth()
  const isAdmin = role === 'ADMIN'

  const [stats, setStats] = useState(null)
  const [products, setProducts] = useState([])
  const [messages, setMessages] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    // Cada rol pide solo lo que tiene permitido ver.
    const requests = isAdmin
      ? [productService.getAll(), orderService.getAll(), bffService.getAdminDashboard(), contactService.getAll()]
      : [productService.getAll(), orderService.getAll()]

    // Promise.all: las peticiones salen en paralelo, no una tras otra.
    Promise.all(requests)
      .then(([productsRes, ordersRes, dashboardRes, messagesRes]) => {
        setProducts(productsRes.data)
        setOrders(ordersRes.data)
        if (isAdmin) {
          setStats(dashboardRes.data)
          setMessages(messagesRes.data)
        }
      })
      .catch((err) => setError(getErrorMessage(err, 'No se pudo cargar el panel.')))
      .finally(() => setLoading(false))
  }, [isAdmin])

  // ------------------------------------------------------------ productos (CRUD)

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  function startEdit(product) {
    setEditingId(product.id)
    setForm({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      stock: String(product.stock),
      category: product.category,
      imageUrl: product.imageUrl || '',
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(EMPTY_FORM)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const cleanName = form.name.trim()
    const parsedPrice = Number(form.price)
    const parsedStock = Number(form.stock)

    if (cleanName.length < 2) {
      setError('El nombre del producto debe tener al menos 2 caracteres.')
      return
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setError('El precio debe ser un número mayor o igual a 0.')
      return
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setError('El stock debe ser un número mayor o igual a 0.')
      return
    }

    // Mismo formato que ProductRequest en el backend
    const payload = {
      name: cleanName,
      description: form.description.trim(),
      price: parsedPrice,
      stock: parsedStock,
      category: form.category,
      imageUrl: form.imageUrl.trim() || null,
    }

    try {
      if (editingId) {
        const { data } = await productService.update(editingId, payload) // PUT
        setProducts((current) => current.map((p) => (p.id === editingId ? data : p)))
      } else {
        const { data } = await productService.create(payload) // POST
        setProducts((current) => [data, ...current])
      }
      cancelEdit()
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo guardar el producto.'))
    }
  }

  async function handleDelete(product) {
    if (!window.confirm(`¿Eliminar "${product.name}"?`)) return
    try {
      await productService.delete(product.id) // DELETE → 204 No Content
      setProducts((current) => current.filter((p) => p.id !== product.id))
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo eliminar el producto.'))
    }
  }

  // ------------------------------------------------------------ mensajes

  async function handleMarkAsRead(id) {
    try {
      const { data } = await contactService.markAsRead(id) // PATCH → devuelve el mensaje actualizado
      setMessages((current) => current.map((m) => (m.id === id ? data : m)))
      setStats((current) =>
        current ? { ...current, unreadMessagesCount: Math.max(0, current.unreadMessagesCount - 1) } : current,
      )
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo actualizar el mensaje.'))
    }
  }

  async function handleDeleteMessage(message) {
    if (!window.confirm(`¿Eliminar mensaje de "${message.name}"?`)) return
    try {
      await contactService.remove(message.id) // DELETE → 204 No Content
      setMessages((current) => current.filter((m) => m.id !== message.id))
      if (message.status === 'UNREAD') {
        setStats((current) =>
          current ? { ...current, unreadMessagesCount: Math.max(0, current.unreadMessagesCount - 1) } : current,
        )
      }
    } catch (err) {
      setError(getErrorMessage(err, 'No se pudo eliminar el mensaje.'))
    }
  }

  const paidTotal = orders
    .filter((order) => order.status === 'PAID')
    .reduce((sum, order) => sum + Number(order.total), 0)

  return (
    <main className="page">
      <section className="container page-heading">
        <p className="eyebrow">{isAdmin ? 'Panel de administración' : 'Panel de vendedor'}</p>
        <h1>Bienvenido, {user?.fullName || user?.email}</h1>
        <button className="button button-secondary" onClick={logout}>Cerrar sesión</button>
      </section>

      {error && (
        <div className="container">
          <p className="form-error" role="alert">{error}</p>
        </div>
      )}

      {loading ? (
        <section className="container">
          <p>Cargando panel…</p>
        </section>
      ) : (
        <>
          <section className="container mb-4" aria-label="Resumen de métricas">
            <div className="row g-3">
              {isAdmin && (
                <div className="col-12 col-sm-6 col-lg-3">
                  <article className="panel-card h-100">
                    <p className="eyebrow">Usuarios</p>
                    <h2>{stats?.totalUsers ?? 0}</h2>
                  </article>
                </div>
              )}
              <div className={isAdmin ? 'col-12 col-sm-6 col-lg-3' : 'col-12 col-sm-6'}>
                <article className="panel-card h-100">
                  <p className="eyebrow">Productos</p>
                  <h2>{products.length}</h2>
                </article>
              </div>
              <div className={isAdmin ? 'col-12 col-sm-6 col-lg-3' : 'col-12 col-sm-6'}>
                <article className="panel-card h-100">
                  <p className="eyebrow">Ventas pagadas</p>
                  <h2>{formatCurrency(paidTotal)}</h2>
                </article>
              </div>
              {isAdmin && (
                <div className="col-12 col-sm-6 col-lg-3">
                  <article className="panel-card h-100">
                    <p className="eyebrow">Mensajes sin leer</p>
                    <h2>{stats?.unreadMessagesCount ?? 0}</h2>
                  </article>
                </div>
              )}
            </div>
          </section>

          <section className={`container ${isAdmin ? 'admin-grid' : ''}`}>
            {isAdmin && (
              <div className="panel-card">
                <p className="eyebrow">{editingId ? 'Editar producto' : 'Crear producto'}</p>
                <form onSubmit={handleSubmit} className="auth-form" noValidate>
                  <label>
                    <span>Nombre</span>
                    <input name="name" value={form.name} onChange={handleChange} required />
                  </label>
                  <label>
                    <span>Descripción</span>
                    <textarea name="description" value={form.description} onChange={handleChange} rows="3" />
                  </label>
                  <div className="form-row">
                    <label>
                      <span>Precio</span>
                      <input type="number" min="0" name="price" value={form.price} onChange={handleChange} required />
                    </label>
                    <label>
                      <span>Stock</span>
                      <input type="number" min="0" name="stock" value={form.stock} onChange={handleChange} required />
                    </label>
                  </div>
                  <label>
                    <span>Categoría</span>
                    <select name="category" value={form.category} onChange={handleChange}>
                      {CATEGORIES.map((category) => (
                        <option key={category} value={category}>{category}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>URL de imagen (opcional)</span>
                    <input name="imageUrl" value={form.imageUrl} onChange={handleChange} placeholder="https://..." />
                  </label>
                  <div className="form-row">
                    <button type="submit" className="button button-primary">
                      {editingId ? 'Guardar cambios' : 'Crear producto'}
                    </button>
                    {editingId && (
                      <button type="button" className="button button-secondary" onClick={cancelEdit}>
                        Cancelar
                      </button>
                    )}
                  </div>
                </form>
              </div>
            )}

            <div className="panel-card">
              <p className="eyebrow">Productos</p>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    {isAdmin && <th aria-label="Acciones" />}
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>{product.name}</td>
                      <td>{product.category}</td>
                      <td>{formatCurrency(product.price)}</td>
                      <td>{product.stock}</td>
                      {isAdmin && (
                        <td className="table-actions">
                          <button type="button" className="text-button" onClick={() => startEdit(product)}>Editar</button>
                          <button type="button" className="text-button" onClick={() => handleDelete(product)}>Eliminar</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="container" style={{ marginTop: '2rem' }}>
            <div className="panel-card">
              <p className="eyebrow">Órdenes</p>
              {orders.length === 0 ? (
                <p>Aún no hay órdenes.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Orden</th>
                      <th>Fecha</th>
                      <th>Cliente</th>
                      <th>Detalle</th>
                      <th>Total</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.buyOrder}>
                        <td>{order.buyOrder}</td>
                        <td>{formatDate(order.createdAt)}</td>
                        <td>{order.customerName}<div className="small">{order.userEmail}</div></td>
                        <td>{order.items.map((item) => `${item.quantity}× ${item.productName}`).join(', ')}</td>
                        <td>{formatCurrency(order.total)}</td>
                        <td>
                          <span className={`status-badge status-${order.status.toLowerCase()}`}>
                            {STATUS_LABELS[order.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {isAdmin && (
            <section className="container" style={{ marginTop: '2rem' }}>
              <div className="panel-card">
                <p className="eyebrow">Mensajes de contacto</p>
                {messages.length === 0 ? (
                  <p>No tienes mensajes.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.75rem' }}>
                    {messages.map((message) => (
                      <div key={message.id} className="message-item">
                        <div className="message-head">
                          <strong>{message.name}</strong>
                          <span className={`status-badge status-${message.status.toLowerCase()}`}>
                            {message.status === 'UNREAD' ? 'Nuevo' : 'Leído'}
                          </span>
                        </div>
                        <div className="small">{message.email} · {formatDate(message.createdAt)}</div>
                        <div><strong>{message.subject}</strong></div>
                        <p>{message.message}</p>
                        <div className="d-flex gap-3 mt-2">
                          {message.status === 'UNREAD' && (
                            <button type="button" className="text-button" onClick={() => handleMarkAsRead(message.id)}>
                              Marcar como leído
                            </button>
                          )}
                          <button type="button" className="text-button" onClick={() => handleDeleteMessage(message)}>
                            Eliminar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  )
}
