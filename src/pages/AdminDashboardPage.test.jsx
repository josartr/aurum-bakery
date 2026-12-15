import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import AdminDashboardPage from './AdminDashboardPage'
import { bffService, contactService, orderService, productService } from '../services'

const mockAuthState = {
  user: { fullName: 'Admin Aurum', email: 'admin@tienda.cl' },
  role: 'ADMIN',
  logout: vi.fn(),
}

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockAuthState,
}))

vi.mock('../services', () => ({
  productService: {
    getAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  orderService: {
    getAll: vi.fn(),
  },
  bffService: {
    getAdminDashboard: vi.fn(),
  },
  contactService: {
    getAll: vi.fn(),
    markAsRead: vi.fn(),
    remove: vi.fn(),
  },
  getErrorMessage: (err, fallback) => err?.response?.data?.message || fallback,
}))

beforeEach(() => {
  mockAuthState.role = 'ADMIN'
  mockAuthState.user = { fullName: 'Admin Aurum', email: 'admin@tienda.cl' }
  productService.getAll.mockResolvedValue({
    data: [{ id: 1, name: 'Torta Sacher', category: 'Tortas', price: 32000, stock: 5, description: 'Chocolate' }],
  })
  orderService.getAll.mockResolvedValue({
    data: [
      {
        buyOrder: 'ORD-100',
        createdAt: '2026-11-30T12:00:00Z',
        customerName: 'Camila',
        userEmail: 'camila@aurum.cl',
        items: [{ quantity: 1, productName: 'Torta Sacher' }],
        total: 32000,
        status: 'PAID',
      },
    ],
  })
  bffService.getAdminDashboard.mockResolvedValue({
    data: { totalUsers: 4, unreadMessagesCount: 1 },
  })
  contactService.getAll.mockResolvedValue({
    data: [
      {
        id: 10,
        name: 'Lucas',
        email: 'lucas@aurum.cl',
        subject: 'Consulta evento',
        message: 'Necesito cotización para 40 personas',
        status: 'UNREAD',
        createdAt: '2026-11-30T10:00:00Z',
      },
    ],
  })
  productService.create.mockReset()
  productService.delete.mockReset()
  contactService.markAsRead.mockReset()
  contactService.remove.mockReset()
})

describe('Página AdminDashboardPage', () => {
  it('muestra métricas, CRUD de productos y mensajes para el rol ADMIN', async () => {
    render(<AdminDashboardPage />)

    expect(await screen.findByText(/Panel de administración/i)).toBeInTheDocument()
    expect(screen.getByText('Torta Sacher')).toBeInTheDocument()
    expect(screen.getByText('Consulta evento')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Crear producto/i })).toBeInTheDocument()
  })

  it('restringe a solo lectura de productos y órdenes para el rol SELLER', async () => {
    mockAuthState.role = 'SELLER'
    render(<AdminDashboardPage />)

    expect(await screen.findByText(/Panel de vendedor/i)).toBeInTheDocument()
    expect(screen.getByText('Torta Sacher')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Crear producto/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/Mensajes de contacto/i)).not.toBeInTheDocument()
  })

  it('permite marcar como leído y eliminar mensajes de contacto', async () => {
    contactService.markAsRead.mockResolvedValue({
      data: {
        id: 10,
        name: 'Lucas',
        email: 'lucas@aurum.cl',
        subject: 'Consulta evento',
        message: 'Necesito cotización para 40 personas',
        status: 'READ',
        createdAt: '2026-11-30T10:00:00Z',
      },
    })
    contactService.remove.mockResolvedValue({ status: 204 })
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)

    try {
      render(<AdminDashboardPage />)
      const markBtn = await screen.findByRole('button', { name: /Marcar como leído/i })
      fireEvent.click(markBtn)

      await waitFor(() => {
        expect(contactService.markAsRead).toHaveBeenCalledWith(10)
      })

      const deleteButtons = screen.getAllByRole('button', { name: /^Eliminar$/i })
      fireEvent.click(deleteButtons[deleteButtons.length - 1])

      await waitFor(() => {
        expect(contactService.remove).toHaveBeenCalledWith(10)
      })
    } finally {
      confirmSpy.mockRestore()
    }
  })
})
