import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authService, getErrorMessage } from '../services'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage({ onNavigate }) {
  const { login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Si ProtectedRoute nos mandó aquí, volvemos a la página que el usuario quería ver.
  const redirectTo = location.state?.from || '/'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const errors = {}
    const cleanEmail = email.trim()
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      errors.email = 'Ingresa un correo electrónico válido.'
    }
    if (!password) {
      errors.password = 'Ingresa tu contraseña.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setLoading(true)

    try {
      // 1. axios → POST /api/v1/auth/login  (gateway → BFF → user-auth-service)
      const data = await authService.login({ email: cleanEmail, password })
      // 2. El AuthContext guarda el JWT y redirige según el rol
      login(data, redirectTo)
    } catch (err) {
      // 401 "Credenciales inválidas" o 400 de validación, armados por el GlobalExceptionHandler
      setError(getErrorMessage(err, 'No fue posible iniciar sesión.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="page">
      <section className="container" style={{ maxWidth: 520 }}>
        <div className="page-heading">
          <p className="eyebrow">Bienvenido a Aurum Bakery</p>
          <h1>Iniciar sesión</h1>
          <p>Accede con tu correo y contraseña.</p>
        </div>

        <form className="contact-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-email">Correo electrónico</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="tucorreo@ejemplo.cl"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              required
            />
            {fieldErrors.email && <span id="login-email-error" className="field-error" role="alert">{fieldErrors.email}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Ingresa tu contraseña"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              required
            />
            {fieldErrors.password && <span id="login-password-error" className="field-error" role="alert">{fieldErrors.password}</span>}
          </div>

          <button className="button button-primary" type="submit" disabled={loading}>
            {loading ? 'Ingresando…' : 'Ingresar'}
          </button>

          {error && <p className="form-error" role="alert">{error}</p>}

          <p style={{ marginTop: '1rem' }}>
            ¿Aún no tienes cuenta?{' '}
            <button type="button" className="text-button" onClick={() => onNavigate?.('register')}>
              Crear cuenta
            </button>
          </p>
        </form>
      </section>
    </main>
  )
}
