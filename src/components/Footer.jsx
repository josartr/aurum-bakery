import { BrandMark } from './BrandLogo'

function Footer({ onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="row g-4 footer-grid">
          <div className="col-12 col-md-5 footer-brand-col">
            <div className="footer-brand-lockup">
              <BrandMark size={30} className="brand-mark" />
              <h2>Aurum Bakery</h2>
            </div>
            <p>Pastelería artesanal y panadería de masa madre en lotes pequeños.</p>
          </div>
          <div className="col-12 col-md-4 footer-meta-col">
            <span>Av. Providencia 1234, Santiago</span>
            <span>Lun – Sáb · 09:00 a 19:00</span>
            <a href="mailto:hola@aurumbakery.cl">hola@aurumbakery.cl</a>
          </div>
          {onNavigate && (
            <nav className="col-12 col-md-3 footer-links" aria-label="Navegación del pie de página">
              <a href="#/" onClick={(e) => { e.preventDefault(); onNavigate('inicio') }}>Inicio</a>
              <a href="#/catalogo" onClick={(e) => { e.preventDefault(); onNavigate('catalogo') }}>Catálogo</a>
              <a href="#/nosotros" onClick={(e) => { e.preventDefault(); onNavigate('nosotros') }}>Acerca de nosotros</a>
              <a href="#/eventos" onClick={(e) => { e.preventDefault(); onNavigate('eventos') }}>Eventos</a>
              <a href="#/contacto" onClick={(e) => { e.preventDefault(); onNavigate('contacto') }}>Contacto</a>
            </nav>
          )}
        </div>
      </div>
      <div className="container footer-bottom">
        <small>© 2026 Aurum Bakery. Todos los derechos reservados.</small>
      </div>
    </footer>
  )
}

export default Footer