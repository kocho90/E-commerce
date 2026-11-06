import { useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ArrowRight, Camera, CirclePlay, Heart, Menu, Search, ShoppingBag, UsersRound, X } from 'lucide-react'
import { useStore } from '../store/store.js'

const navItems = [
  ['Discover', '/', '✦'],
  ['All products', '/products', '▦'],
  ['Categories', '/categories', '◈'],
  ['My orders', '/orders', '↗'],
]

function StoreLayout() {
  const { cartCount } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [newsletterMessage, setNewsletterMessage] = useState('')
  const [footerInfo, setFooterInfo] = useState('')
  const navigate = useNavigate()

  const search = (event) => {
    event.preventDefault()
    navigate(`/search?q=${encodeURIComponent(query)}`)
    setMenuOpen(false)
  }

  const subscribeToNewsletter = (event) => {
    event.preventDefault()
    setNewsletterMessage('Thanks for your interest! Newsletter sign-up is not connected yet.')
    event.currentTarget.reset()
  }

  return (
    <div className="store-app">
      <header className="store-header">
        <button className="icon-button mobile-menu-button" type="button" aria-label="Toggle menu" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <Link to="/" className="store-brand"><span className="brand-mark">K</span> Kocho<span className="brand-dot">.</span></Link>
        <form className="header-search" onSubmit={search}>
          <Search size={17} />
          <input aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search for something lovely..." />
          <button type="submit">Search</button>
        </form>
        <div className="header-actions">
          <NavLink className="header-icon" to="/reviews/new" aria-label="Write a review"><Heart size={20} /></NavLink>
          <NavLink className="header-icon cart-icon" to="/cart" aria-label={`Shopping bag, ${cartCount} items`}><ShoppingBag size={20} />{cartCount > 0 && <span>{cartCount}</span>}</NavLink>
          <NavLink className="account-link" to="/account"><span className="avatar">A</span><span>My account</span></NavLink>
        </div>
      </header>
      <div className="store-body">
        <aside className={`store-sidebar ${menuOpen ? 'store-sidebar-open' : ''}`}>
          <p className="sidebar-label">YOUR SPACE</p>
          <nav className="sidebar-nav" aria-label="Main navigation">
            {navItems.map(([label, path, icon]) => (
              <NavLink key={path} to={path} end={path === '/'} onClick={() => setMenuOpen(false)} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
                <span className="sidebar-nav-icon">{icon}</span>{label}
              </NavLink>
            ))}
          </nav>
          <p className="sidebar-label category-label">SHOP BY CATEGORY</p>
          <nav className="category-nav" aria-label="Product categories">
            {['Home & Living', 'Accessories', 'Stationery'].map((category, index) => (
              <NavLink key={category} to={`/categories?category=${encodeURIComponent(category)}`} onClick={() => setMenuOpen(false)} className="category-link">
                <span className={`category-dot category-dot-${index}`} />{category}
              </NavLink>
            ))}
          </nav>
          <div className="sidebar-help">
            <span className="help-sparkle">✳</span>
            <strong>Need a hand?</strong>
            <p>Our friendly team is one message away.</p>
            <Link to="/contact">Get in touch <span>→</span></Link>
          </div>
          <div className="sidebar-footer"><Link to="/about">About us</Link><span>·</span><Link to="/contact">Contact</Link></div>
        </aside>
        <main className="store-main"><Outlet /></main>
      </div>
      <footer className="store-footer">
        <div className="footer-main">
          <section className="footer-brand">
            <Link to="/" className="store-brand"><span className="brand-mark">K</span> Kocho<span className="brand-dot">.</span></Link>
            <p>Thoughtful everyday finds, made to bring a little more joy to your home and routine.</p>
            <div className="footer-socials" aria-label="Social media">
              <a href="https://www.instagram.com/" aria-label="Instagram" target="_blank" rel="noreferrer"><Camera size={18} /></a>
              <a href="https://www.facebook.com/" aria-label="Facebook" target="_blank" rel="noreferrer"><UsersRound size={18} /></a>
              <a href="https://www.youtube.com/" aria-label="YouTube" target="_blank" rel="noreferrer"><CirclePlay size={18} /></a>
            </div>
          </section>

          <nav className="footer-links" aria-label="Customer support">
            <h2>Need a hand?</h2>
            <Link to="/contact">Customer support</Link>
            <Link to="/track-order">Track your order</Link>
            <a href="#footer-faq" onClick={() => setFooterInfo('faq')}>Frequently asked questions</a>
          </nav>

          <nav className="footer-links" aria-label="Shopping information">
            <h2>Good to know</h2>
            <a href="#footer-shipping" onClick={() => setFooterInfo('shipping')}>Shipping &amp; returns</a>
            <Link to="/about">About Kocho</Link>
            <Link to="/contact">Contact us</Link>
          </nav>

          <section className="footer-newsletter">
            <h2>A little joy in your inbox</h2>
            <p>Sign up for lovely finds, new arrivals, and occasional good things.</p>
            <form className="newsletter-form" onSubmit={subscribeToNewsletter}>
              <label className="visually-hidden" htmlFor="footer-newsletter-email">Email address</label>
              <input id="footer-newsletter-email" type="email" placeholder="Your email address" required />
              <button type="submit" aria-label="Sign up for newsletter"><ArrowRight size={18} /></button>
            </form>
            <p className="newsletter-message" aria-live="polite">{newsletterMessage}</p>
          </section>
        </div>

        <details
          className="footer-info"
          id="footer-shipping"
          open={footerInfo === 'shipping'}
          onToggle={(event) => {
            if (event.currentTarget.open) setFooterInfo('shipping')
            else if (footerInfo === 'shipping') setFooterInfo('')
          }}
        >
          <summary>Shipping &amp; returns policy</summary>
          <p>Shipping is free on orders over $50; orders below $50 have a $6 shipping charge. Orders can be returned within 30 days. For help with an order, <Link to="/contact">contact our team</Link>.</p>
        </details>
        <details
          className="footer-info"
          id="footer-faq"
          open={footerInfo === 'faq'}
          onToggle={(event) => {
            if (event.currentTarget.open) setFooterInfo('faq')
            else if (footerInfo === 'faq') setFooterInfo('')
          }}
        >
          <summary>Frequently asked questions</summary>
          <p><strong>How much is shipping?</strong> Shipping is free over $50 and $6 for smaller orders. <strong>Can I track my order?</strong> Visit <Link to="/track-order">Track your order</Link>. <strong>Can I return an item?</strong> Returns are accepted within 30 days; <Link to="/contact">get in touch</Link> for help.</p>
        </details>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Kocho. Made for the little things.</span>
          <Link to="/">Back to top <span aria-hidden="true">↑</span></Link>
        </div>
      </footer>
    </div>
  )
}

export default StoreLayout
