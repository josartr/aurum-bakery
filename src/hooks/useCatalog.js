import { useEffect, useState } from 'react'
import { bffService } from '../services'
import { products as localProducts } from '../data/products'

// Datos visuales que solo existen en el front (fotos importadas por Vite, sabores, textos largos).
const localByName = new Map(localProducts.map((p) => [p.name.toLowerCase(), p]))

/**
 * Combina el producto del backend (fuente de verdad: id, precio, stock, tamaños)
 * con la información visual local (imagen, variedades, detalle).
 */
export function mergeWithLocal(apiProduct) {
  const local = localByName.get(apiProduct.name.toLowerCase()) || {}
  const sizes = apiProduct.sizes?.length
    ? apiProduct.sizes.map((size) => ({ label: size.label, price: Number(size.price) }))
    : undefined

  return {
    ...local,
    id: apiProduct.id,
    name: apiProduct.name,
    category: apiProduct.category,
    description: apiProduct.description || local.description || '',
    details: local.details || apiProduct.description || '',
    price: Number(apiProduct.price),
    stock: apiProduct.stock,
    sizes,
    image: local.image || apiProduct.imageUrl || null,
    unit: local.unit || (sizes ? sizes.map((s) => s.label).join(' · ') : '1 unidad'),
  }
}

/**
 * Carga el catálogo desde el BFF: GET /api/v1/bff/catalog-view.
 * Si el backend no responde, muestra el catálogo local de referencia (sin poder comprar).
 */
export function useCatalog() {
  const [state, setState] = useState({ products: [], loading: true, error: '', fromApi: false })

  useEffect(() => {
    // Evita actualizar el estado si el componente se desmontó antes de que llegue la respuesta.
    let cancelled = false

    bffService
      .getCatalogView()
      .then(({ data }) => {
        if (cancelled) return
        setState({ products: data.products.map(mergeWithLocal), loading: false, error: '', fromApi: true })
      })
      .catch(() => {
        if (cancelled) return
        setState({
          products: localProducts,
          loading: false,
          error: 'No pudimos conectar con el servidor. Mostramos el catálogo de referencia; para comprar, el backend debe estar encendido.',
          fromApi: false,
        })
      })

    return () => {
      cancelled = true
    }
  }, [])

  return state
}
