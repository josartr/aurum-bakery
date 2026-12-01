import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authService, getErrorMessage } from '../services'

const MIN_PASSWORD = 8

export default function RegisterPage({ onNavigate }) {
  const { login } = useAuth()
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    // Validación en el cliente: respuesta inmediata al usuario.
    // El backend vuelve a validar (@NotBlank, @Email, @Size): nunca se confía solo en el front.
    if (password.length < MIN_PASSWORD) {
      setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`)
      return
    }
    if (password !== confirmar) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)
    try {
      // POST /api/v1/auth/register → crea un usuario CLIENT y responde con su JWT
      const data = await authService.register({
        fullName: nombre.trim(),
        email: email.trim(),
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

        <form className="contact-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="registro-nombre">Nombre completo</label>
            <input
              id="registro-nombre"
              type="text"
              autoComplete="name"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              minLength={2}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="registro-email">Correo electrónico</label>
            <input
              id="registro-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="registro-password">Contraseña</label>
            <input
              id="registro-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={MIN_PASSWORD}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="registro-confirmar">Confirmar contraseña</label>
            <input
              id="registro-confirmar"
              type="password"
              autoComplete="new-password"
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              required
            />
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
