import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authService, getErrorMessage } from '../services'

const MIN_PASSWORD = 8
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterPage({ onNavigate }) {
  const { login } = useAuth()
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    // Validación en el cliente: respuesta inmediata al usuario.
    // El backend vuelve a validar (@NotBlank, @Email, @Size): nunca se confía solo en el front.
    const errors = {}
    const cleanName = nombre.trim()
    const cleanEmail = email.trim()

    if (cleanName.length < 2) {
      errors.nombre = 'Ingresa tu nombre completo (mínimo 2 caracteres).'
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      errors.email = 'Ingresa un correo electrónico válido.'
    }
    if (password.length < MIN_PASSWORD) {
      errors.password = `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`
    }
    if (password !== confirmar) {
      errors.confirmar = 'Las contraseñas no coinciden.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setError('Revisa los campos marcados para continuar.')
      return
    }

    setLoading(true)
    try {
      // POST /api/v1/auth/register → crea un usuario CLIENT y responde con su JWT
      const data = await authService.register({
        fullName: cleanName,
        email: cleanEmail,
        password,
      })
      login(data, '/catalogo')
    } catch (err) {
      // 409 si el email ya existe
      setError(getErrorMessage(err, 'No fue posible crear la cuenta.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page">
      <section className="container" style={{ maxWidth: 520 }}>
        <div className="page-heading">
          <p className="eyebrow">Únete a Aurum Bakery</p>
          <h1>Crear cuenta</h1>
          <p>Regístrate para disfrutar de nuestras creaciones.</p>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="registro-nombre">Nombre completo</label>
            <input
              id="registro-nombre"
              type="text"
              autoComplete="name"
              placeholder="Ej. Sofía Martínez"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              minLength={2}
              aria-invalid={Boolean(fieldErrors.nombre)}
              aria-describedby={fieldErrors.nombre ? 'registro-nombre-error' : undefined}
              required
            />
            {fieldErrors.nombre && <span id="registro-nombre-error" className="field-error" role="alert">{fieldErrors.nombre}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="registro-email">Correo electrónico</label>
            <input
              id="registro-email"
              type="email"
              autoComplete="email"
              placeholder="tucorreo@ejemplo.cl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'registro-email-error' : undefined}
              required
            />
            {fieldErrors.email && <span id="registro-email-error" className="field-error" role="alert">{fieldErrors.email}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="registro-password">Contraseña</label>
            <input
              id="registro-password"
              type="password"
              autoComplete="new-password"
              placeholder={`Mínimo ${MIN_PASSWORD} caracteres`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={MIN_PASSWORD}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'registro-password-error' : undefined}
              required
            />
            {fieldErrors.password && <span id="registro-password-error" className="field-error" role="alert">{fieldErrors.password}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="registro-confirmar">Confirmar contraseña</label>
            <input
              id="registro-confirmar"
              type="password"
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmar)}
              aria-describedby={fieldErrors.confirmar ? 'registro-confirmar-error' : undefined}
              required
            />
            {fieldErrors.confirmar && <span id="registro-confirmar-error" className="field-error" role="alert">{fieldErrors.confirmar}</span>}
          </div>

          <button className="button button-primary" type="submit" disabled={loading}>
            {loading ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>

          {error && <p className="form-error" role="alert">{error}</p>}

          <p style={{ marginTop: '1rem' }}>
            ¿Ya tienes una cuenta?{' '}
            <button type="button" className="text-button" onClick={() => onNavigate?.('login')}>
              Iniciar sesión
            </button>
          </p>
        </form>
      </section>
    </main>
  )
}
