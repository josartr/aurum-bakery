import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authService, getErrorMessage } from '../services'

export default function LoginPage({ onNavigate }) {
  const { login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Si ProtectedRoute nos mandó aquí, volvemos a la página que el usuario quería ver.
  const redirectTo = location.state?.from || '/'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      // 1. axios → POST /api/v1/auth/login  (gateway → BFF → user-auth-service)
      const data = await authService.login({ email: email.trim(), password })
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

        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="login-email">Correo electrónico</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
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
