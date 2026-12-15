import { useState } from 'react'
import atelierBoutiqueImg from '../assets/images/atelier_contacto_boutique_1794711906026.jpg'
import MediaImage from '../components/MediaImage'
import { contactService } from '../services'
import { formatCurrency } from '../utils/formatters'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^[+\d\s()-]{8,20}$/

export default function Contacto({ quote = null }) {
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)

  function validatePayload(payload) {
    const errors = {}
    if (!payload.name || payload.name.length < 2) {
      errors.name = 'Ingresa tu nombre completo (mínimo 2 caracteres).'
    }
    if (!payload.email || !EMAIL_REGEX.test(payload.email)) {
      errors.email = 'Ingresa un correo electrónico válido (ej. nombre@correo.cl).'
    }
    if (payload.phone && !PHONE_REGEX.test(payload.phone)) {
      errors.phone = 'Ingresa un teléfono válido (ej. +56 9 1234 5678).'
    }
    if (!payload.message || payload.message.length < 10) {
      errors.message = 'Cuéntanos un poco más en tu mensaje (mínimo 10 caracteres).'
    }
    return errors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    // Se guarda el <form> ANTES del await: después de una espera, React deja
    // event.currentTarget en null y llamar a .reset() lanzaría un error.
    const form = event.currentTarget
    const formData = new FormData(form)
    const payload = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      subject: String(formData.get('subject') || formData.get('reason') || 'Consulta').trim(),
      message: String(formData.get('message') || '').trim(),
    }

    const validationErrors = validatePayload(payload)
    setFieldErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) {
      setSubmitted(false)
      setError('Revisa los campos marcados antes de enviar tu consulta.')
      return
    }

    setLoading(true)
    setError('')

    try {
      await contactService.send(payload)
      setSubmitted(true)
      setFieldErrors({})
      form.reset()
    } catch (err) {
      setError(err?.response?.data?.message || 'No se pudo enviar tu mensaje. Intenta nuevamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page">
      <section className="container page-heading">
        <p className="eyebrow">Atención personalizada</p>
        <h1>Hablemos de tu próxima <em>celebración</em></h1>
        <p className="lead">Estamos aquí para ayudarte a elegir, personalizar y coordinar cada detalle. Respondemos en menos de 24 horas hábiles.</p>
      </section>
      <section className="container contact-layout">
        <aside className="contact-aside">
          <div className="contact-aside-media">
            <MediaImage
              src={atelierBoutiqueImg}
              alt="Mostrador del atelier Aurum Bakery en Santiago con vitrina de pastelería y croissants"
            />
          </div>
          <div className="contact-intro">
            <p className="eyebrow">Atelier Santiago</p>
            <h2>Un buen día comienza con una buena conversación.</h2>
            <p>Cuéntanos qué tienes en mente y nuestro equipo te orientará con opciones, disponibilidad y próximos pasos.</p>
          </div>
          <div className="contact-details">
            <a href="https://wa.me/56912345678" target="_blank" rel="noreferrer"><span>WhatsApp</span><strong>+56 9 1234 5678</strong></a>
            <a href="mailto:hola@aurumbakery.cl"><span>Correo electrónico</span><strong>hola@aurumbakery.cl</strong></a>
            <div><span>Horario de atención</span><strong>Lun – Sáb · 09:00 a 19:00</strong></div>
            <div><span>Visítanos</span><strong>Av. Providencia 1234, Santiago</strong></div>
          </div>
        </aside>
        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="name">Nombre completo</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Ej. Camila Soto"
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
              required
            />
            {fieldErrors.name && <span id="contact-name-error" className="field-error" role="alert">{fieldErrors.name}</span>}
          </div>
          <div className="form-field">
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="tucorreo@ejemplo.com"
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
              required
            />
            {fieldErrors.email && <span id="contact-email-error" className="field-error" role="alert">{fieldErrors.email}</span>}
          </div>
          <div className="form-field">
            <label htmlFor="phone">Teléfono</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+56 9 1234 5678"
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={fieldErrors.phone ? 'contact-phone-error' : undefined}
            />
            {fieldErrors.phone && <span id="contact-phone-error" className="field-error" role="alert">{fieldErrors.phone}</span>}
          </div>
          <div className="form-field">
            <label htmlFor="reason">¿En qué podemos ayudarte?</label>
            <select id="reason" name="reason" defaultValue="evento">
              <option value="evento">Cotizar un evento</option>
              <option value="pedido">Hacer un pedido</option>
              <option value="personalizada">Torta personalizada</option>
              <option value="corporativo">Regalos corporativos</option>
              <option value="otro">Otra consulta</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="message">Cuéntanos más</label>
            <textarea
              id="message"
              name="message"
              rows="5"
              placeholder="Fecha, cantidad de personas, sabores o cualquier detalle importante"
              defaultValue={quote
                ? `Solicito cotización de ${quote.offering} para ${quote.guests} invitados. Logística: ${quote.service}. Presupuesto estimado: ${formatCurrency(quote.estimate)}.${quote.extraNotes ? ` ${quote.extraNotes}.` : ''}`
                : ''}
              aria-invalid={Boolean(fieldErrors.message)}
              aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
              required
            />
            {fieldErrors.message && <span id="contact-message-error" className="field-error" role="alert">{fieldErrors.message}</span>}
          </div>
          <button className="button button-primary" type="submit" disabled={loading}>
            {loading ? 'Enviando...' : 'Enviar consulta'}
          </button>
          {error && <p className="form-error" role="alert">{error}</p>}
          {submitted && (
            <p className="form-success" role="status">
              Gracias por escribirnos. Tu solicitud ha sido recibida por nuestro equipo.
            </p>
          )}
        </form>
      </section>
      <section className="container contact-faq">
        <p className="eyebrow">Preguntas frecuentes</p>
        <div className="faq-grid">
          <div><h3>¿Con cuánta anticipación debo reservar?</h3><p>Recomendamos 72 horas para pedidos simples y 7 a 10 días para eventos o tortas personalizadas.</p></div>
          <div><h3>¿Realizan despacho?</h3><p>Sí, coordinamos despachos programados y servicio de montaje según comuna y disponibilidad.</p></div>
          <div><h3>¿Puedo solicitar una degustación?</h3><p>Para eventos sobre 40 invitados podemos coordinar una degustación previa con nuestro equipo.</p></div>
        </div>
      </section>
    </main>
  )
}