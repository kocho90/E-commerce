import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { ArrowRight, Heart, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { useStore } from '../store/store.js'

const navigation = [
  ['Home', '/home'],
  ['Shop', '/products'],
  ['Categories', '/categories'],
  ['About us', '/about'],
  ['Contact', '/contact'],
]

function StoreLayout() {
  const { cartCount, wishlistCount, categories } = useStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [signedIn, setSignedIn] = useState(false)
  const navigate = useNavigate()
  const navigationItems = signedIn
    ? navigation
    : navigation.map(([label, path]) => [label, path === '/home' ? '/' : path])

  useEffect(() => {
    const updateAuthState = () => setSignedIn(Boolean(localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token') || localStorage.getItem('token')))
    updateAuthState()
    window.addEventListener('auth:changed', updateAuthState)
    return () => window.removeEventListener('auth:changed', updateAuthState)
  }, [])

  const search = (event) => {
    event.preventDefault()
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
    setMenuOpen(false)
  }

  const closeMenu = () => setMenuOpen(false)

  const logout = () => {
    localStorage.removeItem('jwt_token')
    sessionStorage.removeItem('jwt_token')
    localStorage.removeItem('token')
    localStorage.removeItem('user_data')
    sessionStorage.removeItem('user_data')
    localStorage.removeItem('carebox_user')
    window.dispatchEvent(new Event('auth:changed'))
    navigate('/login', { replace: true })
  }

  return (
    <div className="store-app">
      <header className="store-header">
        <Link to={signedIn ? '/home' : '/'} className="store-brand" aria-label="Kocho E-Commerce home" onClick={closeMenu}>
          <span className="brand-mark">K</span>
          <span className="brand-copy"><strong>KOCHO</strong><small>E-COMMERCE</small></span>
        </Link>

        <nav className={`store-navigation${menuOpen ? ' store-navigation-open' : ''}`} aria-label="Main navigation">
          {navigationItems.map(([label, path]) => (
            <NavLink key={path} to={path} end={path === '/'} onClick={closeMenu} className={({ isActive }) => `store-nav-link${isActive ? ' active' : ''}`}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="store-header-actions">
          <form className="header-search" onSubmit={search} role="search">
            <Search size={17} aria-hidden="true" />
            <input aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" />
            <button type="submit" aria-label="Submit product search"><ArrowRight size={16} /></button>
          </form>
          <NavLink className="header-icon" to="/wishlist" aria-label={`Wishlist, ${wishlistCount} saved products`}>
            <Heart size={20} />
            {wishlistCount > 0 && <span className="header-count">{wishlistCount}</span>}
          </NavLink>
          <NavLink className="header-icon cart-icon" to="/cart" aria-label={`Shopping cart, ${cartCount} items`}>
            <ShoppingBag size={20} />
            {cartCount > 0 && <span className="header-count">{cartCount}</span>}
          </NavLink>
          <Link className="account-link" to={signedIn ? '/account' : '/login'}>
            <UserRound size={17} />
            <span>{signedIn ? 'Account' : 'Sign in'}</span>
          </Link>
          {!signedIn && <Link className="header-signup" to="/register">Sign up</Link>}
          {signedIn && <button className="header-icon header-logout" type="button" onClick={logout} aria-label="Sign out">Sign out</button>}
        </div>

        <button className="mobile-menu-button" type="button" aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      <main className="store-main"><Outlet /></main>

      <footer className="store-footer">
        <div className="footer-main">
          <section className="footer-brand">
            <Link to={signedIn ? '/home' : '/'} className="store-brand">
              <span className="brand-mark">K</span>
              <span className="brand-copy"><strong>KOCHO</strong><small>E-COMMERCE</small></span>
            </Link>
            <p>Discover products, explore the catalog, and shop with Kocho E-Commerce.</p>
          </section>

          <nav className="footer-links" aria-label="Quick links">
            <h2>Explore</h2>
            <Link to="/products">Shop all products</Link>
            <Link to="/categories">All categories</Link>
            <Link to="/about">About Kocho</Link>
            <Link to="/contact">Contact</Link>
          </nav>

          <nav className="footer-links" aria-label="Product categories">
            <h2>Categories</h2>
            {categories.slice(0, 5).map((category) => <Link key={category._id || category.name} to={`/products?category=${encodeURIComponent(category.name)}`}>{category.name}</Link>)}
            {categories.length > 5 && <Link to="/categories">View all categories</Link>}
          </nav>

          <nav className="footer-links" aria-label="Customer support">
            <h2>Customer support</h2>
            <Link to="/contact">Get in touch</Link>
            <Link to="/track-order">Track an order</Link>
            <Link to="/orders">My orders</Link>
            <Link to="/account">My account</Link>
          </nav>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} KOCHO E-COMMERCE</span>
          <Link to="/products">Browse the catalog <ArrowRight size={14} /></Link>
        </div>
      </footer>
    </div>
  )
}

export default StoreLayout
