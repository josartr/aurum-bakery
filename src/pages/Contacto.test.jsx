import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Contacto from './Contacto'
import { contactService } from '../services'

// El formulario ahora llama al backend (POST /api/v1/contact).
// En el test se reemplaza esa llamada por un mock para no depender del servidor.
vi.mock('../services', () => ({
  contactService: { send: vi.fn() },
}))

beforeEach(() => {
  contactService.send.mockReset()
})

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText(/Nombre completo/i), { target: { value: 'Juan Perez' } })
  fireEvent.change(screen.getByLabelText(/Correo electrónico/i), { target: { value: 'juan@ejemplo.com' } })
  fireEvent.change(screen.getByLabelText(/Cuéntanos más/i), { target: { value: 'Cotización de prueba' } })
  fireEvent.click(screen.getByRole('button', { name: /Enviar consulta/i }))
}

describe('Página de Contacto', () => {
  it('renderiza la información de contacto y horarios', () => {
    render(<Contacto />)
    expect(screen.getByText(/hola@aurumbakery.cl/i)).toBeInTheDocument()
    expect(screen.getByText(/09:00 a 19:00/i)).toBeInTheDocument()
  })

  it('exige los campos obligatorios y valida el formato del correo', () => {
    render(<Contacto />)

    const nombre = screen.getByLabelText(/Nombre completo/i)
    const correo = screen.getByLabelText(/Correo electrónico/i)
    const mensaje = screen.getByLabelText(/Cuéntanos más/i)

    expect(nombre).toBeRequired()
    expect(correo).toBeRequired()
    expect(mensaje).toBeRequired()

    expect(nombre).toBeInvalid()
    expect(correo).toBeInvalid()
    expect(mensaje).toBeInvalid()

    fireEvent.change(correo, { target: { value: 'alejandra' } })
    expect(correo).toBeInvalid()

    fireEvent.change(correo, {
      target: { value: 'alejandra@ejemplo.com' },
    })
    expect(correo).toBeValid()
  })

  it('muestra el mensaje de confirmación cuando el backend responde 201', async () => {
    contactService.send.mockResolvedValue({ status: 201, data: { id: 1, status: 'UNREAD' } })
    render(<Contacto />)

    fillAndSubmit()

    // findBy espera (async) a que termine la promesa de la petición HTTP
    expect(await screen.findByRole('status')).toHaveTextContent(/Gracias por escribirnos/i)
    expect(contactService.send).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Juan Perez', email: 'juan@ejemplo.com', message: 'Cotización de prueba' }),
    )
  })

  it('muestra el mensaje de error que envía el backend si la petición falla', async () => {
    contactService.send.mockRejectedValue({ response: { data: { message: 'email: Formato de email inválido' } } })
    render(<Contacto />)

    fillAndSubmit()

    expect(await screen.findByText(/Formato de email inválido/i)).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
