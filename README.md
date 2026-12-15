# Aurum Bakery

Sitio web de **Aurum Bakery**, pastelería artesanal y taller en Providencia, Santiago de Chile. Aplicación SPA construida con React y Vite que combina catálogo interactivo, carrito persistente, sección editorial de historia del obrador y cotizador de mesas dulces para eventos.

## Funcionalidades

- **Inicio (`#/inicio`)**: Hero editorial con carrusel de 4 diapositivas, sección cálida **Acerca de nosotros**, pilares de oficio artesanal, selección de favoritos de la casa y llamado a eventos.
- **Catálogo interactivo (`#/catalogo`)**:
  - **24 productos** con fotografía de estudio local organizada en 6 categorías: **Tortas**, **Bollería**, **Pasteles**, **Galletas**, **Panadería** y **Brunch** (`Brunch Aurum` y `Brunch Americano` individuales).
  - **Skeleton screens minimalistas** (`ProductGridSkeleton`, `ProductCardSkeleton` y `MediaImage`) durante transiciones de categoría y carga de imágenes.
  - **3 tamaños adaptados por tipo de torta** (porciones y precios dinámicos según arquitectura de cada torta).
  - **Selección guiada**: al presionar **Añadir al carrito** en productos con múltiples sabores, rellenos o tamaños se abre el modal de detalle para elegir las opciones antes de agregarlos.
  - Buscador en tiempo real por nombre, categoría o relleno.
- **Acerca de nosotros (`#/nosotros`)**: Historia del obrador en Providencia, pilares de oficio, hospitalidad y materias primas nobles.
- **Eventos (`#/eventos`)**: Hero editorial, 4 categorías de celebraciones, 3 paquetes de mesas dulces (20, 50 y 100 invitados), carta de sabores (bizcochos, rellenos y coberturas), calculadora interactiva, formulario de cotización y 5 preguntas frecuentes (FAQ).
- **Contacto (`#/contacto`)**: Información de atención del atelier, validación HTML y envío prellenado de solicitudes desde Eventos.
- **Carrito lateral (`CartDrawer`)**: Estado global (`CartContext`) con persistencia en `localStorage`, control de cantidades, selección de retiro en tienda o despacho y resumen de pedido.
- **Identidad visual unificada**: Cabecera y pie de página en petróleo profundo (`#0D3B44`), superficies en alabastro (`#FAF8F4`), acentos en oro champagne (`#C9A449`), isotipo SVG propio (`BrandLogo`, `favicon.svg`) y navegación por hash routing sin servidor adicional.

## Integración con el backend (EP3)

El frontend consume la API REST del repositorio `aurum-bakery-backend` a través del API Gateway (`VITE_API_URL=http://localhost:8080/api/v1`, ver `.env.example`).

| Capa | Archivo | Qué hace |
| :--- | :--- | :--- |
| Cliente HTTP | `src/services/api.js` | Instancia de **axios** con `baseURL`, interceptor que agrega `Authorization: Bearer <JWT>` y manejo de `401` (cierra sesión → `#/login`) |
| Servicios | `src/services/*Service.js` | Una función por endpoint (`authService`, `productService`, `orderService`, `contactService`, `bffService`) |
| Sesión | `src/context/AuthContext.jsx` | Guarda token y usuario en `localStorage`, restaura la sesión al recargar **solo si el JWT no expiró**, cierre automático al vencer y `hasRole(...)` |
| Restricciones | `src/components/ProtectedRoute.jsx`, `Header.jsx` | Rutas y menú según rol: `ADMIN` (panel completo), `SELLER` (productos y órdenes, solo lectura), `CLIENT` (tienda y mis pedidos) |
| Catálogo | `src/hooks/useCatalog.js` | `GET /bff/catalog-view`; precios, stock y tamaños vienen del backend |
| Pago | `src/components/CartDrawer.jsx`, `src/pages/PagoResultado.jsx` | `POST /orders/checkout` → redirección a **Webpay Plus** → retorno a `#/pago/resultado` |

Usuarios de prueba: `admin@tienda.cl / admin123`, `vendedor@tienda.cl / vendedor123`, o crea un cliente en `#/register`. Tarjeta de prueba Webpay: VISA `4051 8856 0044 6623`, CVV `123` (RUT `11.111.111-1`, clave `123`).

## Tecnologías

- React 19
- Bootstrap 5 (grilla responsiva y utilidades en `main.jsx`, `Nosotros.jsx`, `Footer.jsx`, `AdminDashboardPage.jsx`)
- Axios (consumo de API REST con JWT y renovación automática vía `refreshToken`)
- React Router (HashRouter + rutas protegidas)
- Vite 8
- JavaScript moderno (ES Modules)
- CSS personalizado y responsive (`index.css`, `App.css`)
- Google Fonts: `Playfair Display` y `DM Sans`
- Vitest + Testing Library (`@testing-library/react`, `jsdom`, `@vitest/coverage-v8`) y ESLint

## Ejecutar localmente

```bash
npm install
npm run dev
```

Compilar para producción:

```bash
npm run build
```

Previsualizar el build de producción:

```bash
npm run preview
```

Revisar calidad del código (lint):

```bash
npm run lint
```

Ejecutar pruebas unitarias y reporte de cobertura:

```bash
npx vitest run --coverage
```

## Estructura

```text
public/
└── favicon.svg                # Isotipo vectorial de Aurum Bakery
src/
├── assets/
│   └── images/                # 24 fotografías de catálogo, héroes y secciones editoriales
├── components/
│   ├── BrandLogo.jsx          # Isotipo BrandMark e ícono CartIcon
│   ├── CartDrawer.jsx         # Panel lateral del carrito y checkout con Webpay Plus
│   ├── Footer.jsx             # Pie de página institucional con grilla Bootstrap y enlaces semánticos
│   ├── Header.jsx             # Cabecera principal, navegación por rol y acceso al carrito
│   ├── MediaImage.jsx         # Carga de imágenes con skeleton y fallback vectorial
│   ├── ProductSkeleton.jsx    # Marcadores skeleton minimalistas para la grilla
│   └── ProtectedRoute.jsx     # Guardia de rutas según autenticación y roles (ADMIN, SELLER, CLIENT)
├── context/
│   ├── AuthContext.jsx        # Sesión JWT + refreshToken persistente, renovación proactiva y roles
│   ├── CartContext.jsx        # Provider y persistencia del carrito en localStorage
│   └── cartContextObject.js   # Definición del contexto del carrito
├── data/
│   ├── pages.js               # Rutas principales de la SPA
│   └── products.js            # Catálogo base con imágenes locales, categorías y opciones
├── hooks/
│   ├── useCart.js             # Hook de acceso al carrito
│   └── useCatalog.js          # Hook de carga del catálogo desde BFF (/bff/catalog-view)
├── pages/
│   ├── AdminDashboardPage.jsx # Panel ADMIN (CRUD productos/mensajes/métricas) y SELLER (solo lectura)
│   ├── Catalogo.jsx           # Catálogo filtrable, skeletons y modal de selección
│   ├── Contacto.jsx           # Formulario con validación JS por campo y envío a API REST
│   ├── Eventos.jsx            # Paquetes de mesas dulces, sabores, cotizador y FAQ
│   ├── Inicio.jsx             # Portada, carrusel, Acerca de nosotros y destacados
│   ├── LoginPage.jsx          # Inicio de sesión con validación JS y JWT
│   ├── MisPedidos.jsx         # Historial de órdenes del cliente autenticado
│   ├── Nosotros.jsx           # Historia del obrador, grilla Bootstrap y video embebido
│   ├── PagoResultado.jsx      # Comprobante de retorno de Transbank Webpay Plus
│   └── RegisterPage.jsx       # Registro de nuevos clientes con validación JS
├── services/
│   ├── api.js                 # Instancia Axios, interceptor Bearer JWT y refresh automático en 401
│   ├── authService.js         # login, register y refresh
│   ├── bffService.js          # catalog-view y admin-dashboard
│   ├── contactService.js      # send, getAll, markAsRead, remove
│   ├── orderService.js        # checkout, getMyOrders, getAll, getByBuyOrder
│   └── productService.js      # CRUD de productos
├── utils/
│   └── formatters.js          # Formateo de moneda CLP y utilidades
├── App.css                    # Sistema de diseño, paleta y estilos responsive
├── App.jsx                    # Enrutamiento HashRouter y rutas protegidas
├── index.css                  # Tipografía, variables base y reset global
├── main.jsx                   # Punto de entrada de React + Bootstrap 5
└── setupTests.js              # Configuración de Testing Library para Vitest
```
