import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Check, ChevronRight, Code2, Mail, MessageCircle, Minus, Plus, Printer, Star, Trash2 } from 'lucide-react'
import { products, useStore } from '../store/store.js'

const money = (amount) => `$${amount.toFixed(2)}`

function PageTitle({ eyebrow, title, description, action }) {
  return (
    <div className="page-title-row">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="page-title">{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action}
    </div>
  )
}

function ProductCard({ product }) {
  const { addToCart } = useStore()
  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-image" style={{ '--product-tint': product.color }}>
        <span className="product-emoji" aria-hidden="true">{product.icon}</span>
        <span className="product-badge">Bestseller</span>
        <span className="quick-view">View item <ArrowUpRight size={14} /></span>
      </Link>
      <div className="product-info">
        <p className="product-category">{product.category}</p>
        <Link to={`/products/${product.id}`} className="product-name">{product.name}</Link>
        <div className="product-bottom"><span className="product-rating"><Star size={13} fill="currentColor" /> {product.rating} <span>({product.reviews})</span></span><strong>{money(product.price)}</strong></div>
        <button className="add-button" type="button" onClick={() => addToCart(product)}>Add to bag <Plus size={15} /></button>
      </div>
    </article>
  )
}

function ProductGrid({ items }) {
  if (!items.length) return <div className="empty-state"><span>⌕</span><h2>No products found</h2><p>Try a different search or browse all of our lovely finds.</p><Link className="button button-primary" to="/products">Browse products</Link></div>
  return <div className="product-grid">{items.map((product) => <ProductCard key={product.id} product={product} />)}</div>
}

export function Home() {
  return (
    <div className="page-content">
      <section className="hero-panel">
        <div className="hero-copy"><span className="hero-tag"><span /> LITTLE THINGS, BIG JOY</span><h1>Find your new<br />favorite <em>thing.</em></h1><p>Thoughtful everyday finds, made to bring a little more joy to your home and routine.</p><Link to="/products" className="button button-dark">Explore the collection <ArrowRight size={17} /></Link><div className="hero-social"><span className="avatar-stack"><b>M</b><b>J</b><b>A</b></span><span>Loved by <strong>2,400+</strong> happy customers</span></div></div>
        <div className="hero-art" aria-label="A curated collection of home goods"><div className="art-sun" /><div className="art-card art-card-main"><span>✿</span><b>make room<br />for joy</b><small>little moments matter</small></div><div className="art-object art-mug">☕</div><div className="art-object art-flower">🌼</div><div className="art-note">MADE FOR YOUR EVERYDAY <span>↗</span></div></div>
      </section>
      <section className="portfolio-intro">
        <div className="portfolio-intro-icon"><Code2 size={22} /></div>
        <div>
          <p className="eyebrow">MEET THE DEVELOPER</p>
          <h2>Hi, I'm Adudu Kocho.</h2>
          <p>I am a software developer with experience in both frontend and backend development. I specialize in building responsive and functional web applications, connecting frontend interfaces with backend systems to deliver complete software solutions.</p>
          <Link to="/about" className="text-link">More about me <ArrowRight size={16} /></Link>
        </div>
      </section>
      <section className="home-section">
        <div className="section-heading"><div><p className="eyebrow">A FEW GOOD THINGS</p><h2>Customer favorites</h2></div><Link to="/products" className="text-link">View all products <ArrowRight size={16} /></Link></div>
        <ProductGrid items={products.slice(0, 4)} />
      </section>
      <section className="promise-strip"><div><span>✳</span><p><strong>Thoughtfully picked</strong><small>Useful things, chosen with care.</small></p></div><div><span>♧</span><p><strong>Made for everyday</strong><small>Good design that feels like you.</small></p></div><div><span>♡</span><p><strong>Here to help</strong><small>Real people, always happy to help.</small></p></div></section>
    </div>
  )
}

export function About() {
  return <div className="page-content"><PageTitle eyebrow="A LITTLE ABOUT US" title={<>Good things, <em>good feelings.</em></>} description="We believe the things you use every day should make you feel something good." /><section className="story-card"><div className="story-art">✿<span>Kocho days<br />start here</span></div><div><p className="eyebrow">OUR STORY</p><h2>A small shop with a big heart.</h2><p>Kocho started with a simple idea: everyday essentials can be useful, beautiful, and thoughtfully made. We bring together pieces from makers and small businesses who care about the details as much as you do.</p><p>Every item in our collection is picked to earn its place in your home. Thanks for being here and making room for the little things.</p><Link className="text-link" to="/products">Meet the collection <ArrowRight size={16} /></Link></div></section><section className="developer-card"><div className="developer-card-icon"><Code2 size={24} /></div><div><p className="eyebrow">ABOUT THE DEVELOPER</p><h2>Adudu Kocho</h2><p>I am a software developer with experience in both frontend and backend development. I specialize in building responsive and functional web applications, connecting frontend interfaces with backend systems to deliver complete software solutions.</p><Link className="text-link" to="/contact">Get in touch <ArrowRight size={16} /></Link></div></section></div>
}

export function Contact() {
  const [submitted, setSubmitted] = useState(false)
  const submit = (event) => { event.preventDefault(); setSubmitted(true) }
  return <div className="page-content"><PageTitle eyebrow="LET'S CONNECT" title="Contact me." description="Have a project in mind or want to get in touch? Reach me using any of the details below." /><div className="form-layout"><form className="form-card" onSubmit={submit}><label>Your name<input required placeholder="e.g. Jamie Lee" /></label><label>Email address<input required type="email" placeholder="you@example.com" /></label><label>What can I help with?<select defaultValue="Project inquiry"><option>Project inquiry</option><option>Frontend development</option><option>Backend development</option><option>Something else</option></select></label><label>Your message<textarea required rows={5} placeholder="Tell me a little more..." /></label><button className="button button-primary" type="submit">Send message <ArrowRight size={16} /></button>{submitted && <p className="form-success"><Check size={16} /> Thanks for reaching out! I'll be in touch soon.</p>}</form><aside className="contact-aside portfolio-contact"><span className="contact-icon"><Mail size={18} /></span><h2>Contact details</h2><p>I'm a software developer open to conversations about web development and new projects.</p><a href="mailto:adudukocho90@gmail.com"><Mail size={15} /> adudukocho90@gmail.com</a><a href="https://wa.me/254704774058" target="_blank" rel="noreferrer"><MessageCircle size={15} /> WhatsApp: 0704774058</a><div className="contact-social-links"><a href="https://github.com/" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={14} /></a><a href="https://www.linkedin.com/" target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={14} /></a></div></aside></div></div>
}

export function Products() {
  const [searchParams] = useSearchParams()
  const [category, setCategory] = useState(searchParams.get('category') || 'All items')
  const searchTerm = searchParams.get('q')?.toLowerCase() || ''
  const visible = products.filter((product) => (category === 'All items' || product.category === category) && (!searchTerm || `${product.name} ${product.category}`.toLowerCase().includes(searchTerm)))
  return <div className="page-content"><PageTitle eyebrow="THE GOOD STUFF" title="All products" description="Useful little things, chosen to make everyday life feel a bit nicer." /><div className="filter-row"><span>{visible.length} lovely finds</span><label className="filter-select"><span className="visually-hidden">Filter products by category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All items</option><option>Home &amp; Living</option><option>Accessories</option><option>Stationery</option></select></label></div><ProductGrid items={visible} /></div>
}

export function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') || ''
  const [query, setQuery] = useState(initialQuery)
  const results = products.filter((product) => `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(initialQuery.trim().toLowerCase()))
  const submit = (event) => { event.preventDefault(); setSearchParams(query.trim() ? { q: query.trim() } : {}) }
  return <div className="page-content"><PageTitle eyebrow="FIND YOUR THING" title="Search" description={initialQuery ? `Showing results for “${initialQuery}”` : 'Looking for something in particular?'} /><form className="search-page-form" onSubmit={submit}><input autoFocus aria-label="Search products" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try “home”, “mug”, or “tote”" /><button className="button button-primary" type="submit">Search</button></form>{initialQuery && <div className="filter-row"><span>{results.length} {results.length === 1 ? 'result' : 'results'}</span><Link className="text-link" to="/products">Clear search</Link></div>}<ProductGrid items={initialQuery ? results : products} /></div>
}

export function Categories() {
  const [searchParams] = useSearchParams()
  const categories = ['Home & Living', 'Accessories', 'Stationery']
  const selected = searchParams.get('category')
  return <div className="page-content"><PageTitle eyebrow="FIND YOUR CORNER" title="Shop by category" description="A little something for every space, style, and everyday ritual." /><div className="category-cards">{categories.map((category, index) => <Link className={`category-card category-card-${index}`} key={category} to={`/products?category=${encodeURIComponent(category)}`}><span>{['🏡', '👜', '✏️'][index]}</span><div><strong>{category}</strong><small>{products.filter((product) => product.category === category).length} handpicked finds</small></div><ArrowUpRight size={19} /></Link>)}</div>{selected && <div className="home-section"><div className="section-heading"><h2>{selected}</h2><Link to="/products" className="text-link">All products <ArrowRight size={16} /></Link></div><ProductGrid items={products.filter((product) => product.category === selected)} /></div>}</div>
}

export function ProductDetails() {
  const { productId } = useParams()
  const product = products.find((item) => item.id === productId)
  const { addToCart } = useStore()
  const [added, setAdded] = useState(false)
  if (!product) return <div className="page-content"><div className="empty-state"><h2>We couldn't find that item.</h2><Link className="button button-primary" to="/products">Back to products</Link></div></div>
  return <div className="page-content"><div className="breadcrumb"><Link to="/">Home</Link><ChevronRight size={14} /><Link to="/products">Products</Link><ChevronRight size={14} /><span>{product.name}</span></div><section className="detail-layout"><div className="detail-image" style={{ '--product-tint': product.color }}><span>{product.icon}</span><small>THOUGHTFULLY PICKED FOR YOU</small></div><div className="detail-info"><p className="eyebrow">{product.category.toUpperCase()}</p><h1>{product.name}</h1><div className="detail-rating"><span><Star size={15} fill="currentColor" /> {product.rating}</span> <span>({product.reviews} kind reviews)</span></div><strong className="detail-price">{money(product.price)}</strong><p className="detail-description">{product.description}</p><p className="stock-status"><span /> In stock and ready to ship</p><button className="button button-primary detail-add" type="button" onClick={() => { addToCart(product); setAdded(true) }}>{added ? <><Check size={17} /> Added to your bag</> : <>Add to bag <ShoppingBagIcon /></>}</button><p className="shipping-note">♡ &nbsp; Free shipping on orders over $50</p><div className="detail-perks"><span>✓ Easy 30-day returns</span><span>✓ Carefully packed with love</span></div></div></section><section className="home-section"><div className="section-heading"><h2>You might also love</h2></div><ProductGrid items={products.filter((item) => item.id !== product.id).slice(0, 3)} /></section></div>
}

function ShoppingBagIcon() {
  return <ArrowRight size={17} />
}

export function Cart() {
  const { cart, cartTotal, updateQuantity } = useStore()
  const shipping = cartTotal >= 50 || cartTotal === 0 ? 0 : 6
  return <div className="page-content"><PageTitle eyebrow="YOUR LITTLE FINDS" title="Shopping bag" description={`${cart.reduce((total, item) => total + item.quantity, 0)} items in your bag`} /><div className="cart-layout"><section className="cart-items">{cart.length ? cart.map((item) => <article className="cart-item" key={item.id}><div className="cart-item-image" style={{ '--product-tint': item.color }}>{item.icon}</div><div className="cart-item-description"><Link to={`/products/${item.id}`}>{item.name}</Link><span>{item.category}</span><strong>{money(item.price)}</strong></div><div className="quantity-control"><button type="button" aria-label={`Remove one ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity - 1)}><Minus size={14} /></button><span>{item.quantity}</span><button type="button" aria-label={`Add one ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity + 1)}><Plus size={14} /></button></div><button className="remove-button" type="button" aria-label={`Remove ${item.name}`} onClick={() => updateQuantity(item.id, 0)}><Trash2 size={17} /></button></article>) : <div className="empty-state cart-empty"><span>♡</span><h2>Your bag is taking a little break.</h2><p>Find something lovely to bring home.</p><Link to="/products" className="button button-primary">Explore products <ArrowRight size={16} /></Link></div>}<Link className="text-link continue-shopping" to="/products">← Continue shopping</Link></section><aside className="order-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong>{money(cartTotal)}</strong></div><div><span>Shipping</span><strong>{shipping === 0 ? 'Free' : money(shipping)}</strong></div>{cartTotal > 0 && cartTotal < 50 && <p className="shipping-nudge">You're {money(50 - cartTotal)} away from free shipping!</p>}<div className="summary-total"><span>Total</span><strong>{money(cartTotal + shipping)}</strong></div><Link className={`button button-primary checkout-button${cart.length ? '' : ' is-disabled'}`} aria-disabled={!cart.length} to={cart.length ? '/checkout' : '/products'}>Continue to checkout <ArrowRight size={16} /></Link><p className="secure-note">🔒 Secure checkout · Easy 30-day returns</p></aside></div></div>
}

export function Checkout() {
  const { cart, cartTotal, placeOrder } = useStore()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const shipping = cartTotal >= 50 || cartTotal === 0 ? 0 : 6
  const submit = (event) => {
    event.preventDefault()
    if (!cart.length) { setError('Your bag is empty. Add something before checking out.'); return }
    const formData = new FormData(event.currentTarget)
    const order = placeOrder({ name: formData.get('name'), email: formData.get('email'), address: formData.get('address'), city: formData.get('city') })
    navigate(`/orders/${order.id}`)
  }
  return <div className="page-content"><PageTitle eyebrow="ALMOST YOURS" title="Checkout" description="Add your details below and we'll take care of the rest." />{!cart.length && <div className="inline-notice">Your shopping bag is empty. <Link to="/products">Browse products</Link> to get started.</div>}<form className="checkout-layout" onSubmit={submit}><section className="form-card checkout-form"><h2>Contact information</h2><label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label><h2>Shipping address</h2><div className="form-two-col"><label>Full name<input name="name" required placeholder="Jamie Lee" /></label><label>Phone number<input name="phone" type="tel" placeholder="(555) 000-0000" /></label></div><label>Street address<input name="address" required placeholder="123 Main Street" /></label><div className="form-two-col"><label>City and state<input name="city" required placeholder="Portland, OR" /></label><label>ZIP code<input name="zip" required placeholder="97205" /></label></div><h2>Payment</h2><div className="payment-placeholder"><span>▣</span><div><strong>Demo checkout</strong><small>No payment will be collected in this preview.</small></div><span className="demo-pill">DEMO</span></div>{error && <p className="form-error">{error}</p>}<button className="button button-primary" type="submit">Place demo order <ArrowRight size={16} /></button></section><aside className="order-summary"><h2>Your order</h2>{cart.map((item) => <div className="checkout-item" key={item.id}><span className="checkout-item-icon" style={{ '--product-tint': item.color }}>{item.icon}</span><span>{item.name} <small>× {item.quantity}</small></span><strong>{money(item.price * item.quantity)}</strong></div>)}<div><span>Subtotal</span><strong>{money(cartTotal)}</strong></div><div><span>Shipping</span><strong>{shipping === 0 ? 'Free' : money(shipping)}</strong></div><div className="summary-total"><span>Total</span><strong>{money(cartTotal + shipping)}</strong></div><p className="secure-note">You can review your order before it's confirmed.</p></aside></form></div>
}

export function MyOrders() {
  const { orders } = useStore()
  return <div className="page-content"><PageTitle eyebrow="YOUR PURCHASES" title="My orders" description="All your lovely finds, in one place." action={<Link className="button button-outline" to="/track-order">Track an order</Link>} />{orders.length ? <div className="orders-list">{orders.map((order) => <article className="order-card" key={order.id}><div className="order-card-head"><div><span className="order-number">{order.id}</span><span className="order-date">Placed {order.date}</span></div><span className="status-pill"><span />{order.status}</span></div><div className="order-card-body"><div className="order-thumbnails">{order.items.map((item, index) => <span key={`${order.id}-${item.id}-${index}`} style={{ '--product-tint': item.color }}>{item.icon}</span>)}</div><span>{order.items.length} {order.items.length === 1 ? 'item' : 'items'}</span><strong>{money(order.items.reduce((sum, item) => sum + item.price * item.quantity, 0))}</strong><Link to={`/orders/${order.id}`} className="text-link">View order <ArrowRight size={15} /></Link></div></article>)}</div> : <div className="empty-state"><span>▧</span><h2>No orders just yet</h2><p>Your next favorite thing is waiting to be found.</p><Link className="button button-primary" to="/products">Shop the collection</Link></div>}</div>
}

export function OrderDetails() {
  const { orderId } = useParams()
  const { orders } = useStore()
  const order = orders.find((item) => item.id === orderId)
  if (!order) return <div className="page-content"><div className="empty-state"><h2>We couldn't find that order.</h2><Link to="/orders" className="button button-primary">Back to my orders</Link></div></div>
  const total = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return <div className="page-content"><div className="breadcrumb"><Link to="/orders">My orders</Link><ChevronRight size={14} /><span>{order.id}</span></div><PageTitle eyebrow="ORDER DETAILS" title={`Thanks, ${order.details?.name?.split(' ')[0] || 'friend'}!`} description={`Order ${order.id} was placed on ${order.date}.`} action={<span className="status-pill"><span />{order.status}</span>} /><div className="order-detail-layout"><section className="form-card"><h2>Items in your order</h2>{order.items.map((item, index) => <div className="cart-item order-detail-item" key={`${item.id}-${index}`}><div className="cart-item-image" style={{ '--product-tint': item.color }}>{item.icon}</div><div className="cart-item-description"><span className="order-item-name">{item.name}</span><span>Quantity: {item.quantity}</span></div><strong>{money(item.price * item.quantity)}</strong></div>)}<div className="summary-total"><span>Order total</span><strong>{money(total)}</strong></div></section><aside className="form-card address-card"><h2>Shipping to</h2><strong>{order.details?.name || 'Alex Morgan'}</strong><p>{order.details?.address || '24 Market Street'}</p><p>{order.details?.city || 'Portland, OR 97205'}</p><Link className="text-link" to="/track-order">Track your order <ArrowRight size={15} /></Link><Link className="text-link" to="/invoice">View invoice <ArrowRight size={15} /></Link></aside></div></div>
}

export function TrackOrder() {
  const { orders } = useStore()
  const [orderId, setOrderId] = useState(orders[0]?.id || '')
  const [searched, setSearched] = useState(false)
  const order = orders.find((item) => item.id.toLowerCase() === orderId.trim().toLowerCase())
  return <div className="page-content"><PageTitle eyebrow="IT'S ON ITS WAY" title="Track your order" description="Enter your order number to see where your delivery is." /><form className="track-form" onSubmit={(event) => { event.preventDefault(); setSearched(true) }}><label htmlFor="order-number">Order number</label><div><input id="order-number" value={orderId} onChange={(event) => { setOrderId(event.target.value); setSearched(false) }} placeholder="e.g. ORD-2048" required /><button className="button button-primary" type="submit">Track order <ArrowRight size={16} /></button></div><small>You can find your order number in your confirmation email.</small></form>{searched && (order ? <section className="tracking-card"><div className="tracking-header"><div><p className="eyebrow">ORDER {order.id}</p><h2>Your order is {order.status.toLowerCase()}.</h2></div><span className="status-pill"><span />{order.status}</span></div><div className="tracking-steps"><div className="tracking-step done"><span><Check size={14} /></span><strong>Order confirmed</strong><small>We've got your order</small></div><div className={`tracking-step ${order.status !== 'Confirmed' ? 'done' : 'current'}`}><span>{order.status !== 'Confirmed' ? <Check size={14} /> : '2'}</span><strong>On its way</strong><small>Carefully packed and shipped</small></div><div className="tracking-step"><span>3</span><strong>Delivered</strong><small>Enjoy your new find!</small></div></div></section> : searched && <div className="inline-notice notice-error">We couldn't find an order with that number. Please check it and try again.</div>)}</div>
}

export function Invoice() {
  const { orders, profile } = useStore()
  const order = orders[0]
  if (!order) return <div className="page-content"><div className="empty-state"><h2>No invoice to show yet.</h2><Link to="/orders" className="button button-primary">View my orders</Link></div></div>
  const total = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return <div className="page-content invoice-page"><PageTitle eyebrow="YOUR PAPERWORK" title="Invoice" description="A simple summary of your purchase." action={<button className="button button-outline" type="button" onClick={() => window.print()}><Printer size={16} /> Print invoice</button>} /><section className="invoice-card"><div className="invoice-top"><Link to="/" className="store-brand"><span className="brand-mark">K</span> Kocho<span className="brand-dot">.</span></Link><span>INVOICE</span></div><div className="invoice-meta"><div><small>INVOICE FOR</small><strong>{order.details?.name || profile.name}</strong><span>{order.details?.email || profile.email}</span><span>{order.details?.address || '24 Market Street'}</span><span>{order.details?.city || 'Portland, OR 97205'}</span></div><div><small>INVOICE NUMBER</small><strong>{order.id}</strong><small>DATE ISSUED</small><strong>{order.date}</strong></div></div><div className="invoice-table"><div className="invoice-row invoice-table-head"><span>ITEM</span><span>QTY</span><span>PRICE</span><span>TOTAL</span></div>{order.items.map((item, index) => <div className="invoice-row" key={`${item.id}-${index}`}><span>{item.name}</span><span>{item.quantity}</span><span>{money(item.price)}</span><strong>{money(item.price * item.quantity)}</strong></div>)}</div><div className="invoice-total"><span>Total paid</span><strong>{money(total)}</strong></div><p className="invoice-thanks">Thank you for shopping small with Kocho. ♡</p></section></div>
}

export function Profile() {
  const { profile } = useStore()
  return <div className="page-content"><PageTitle eyebrow="YOUR LITTLE CORNER" title="My account" description="Keep your details up to date and make yourself at home." /><div className="account-layout"><AccountNav /><section className="form-card profile-card"><div className="profile-avatar">{profile.name.charAt(0)}</div><p className="eyebrow">PERSONAL DETAILS</p><h2>{profile.name}</h2><div className="profile-detail"><span>Email</span><strong>{profile.email}</strong></div><div className="profile-detail"><span>Phone</span><strong>{profile.phone}</strong></div><Link to="/account/edit" className="button button-outline">Edit your details <ArrowRight size={16} /></Link></section><section className="form-card profile-shortcuts"><p className="eyebrow">QUICK LINKS</p><Link to="/orders">My orders <ArrowRight size={16} /></Link><Link to="/account/addresses">Saved addresses <ArrowRight size={16} /></Link><Link to="/account/password">Change password <ArrowRight size={16} /></Link></section></div></div>
}

function AccountNav() {
  return <nav className="account-nav" aria-label="Account settings"><Link to="/account">My profile</Link><Link to="/account/edit">Edit profile</Link><Link to="/account/addresses">Addresses</Link><Link to="/account/password">Change password</Link></nav>
}

export function EditProfile() {
  const { profile, setProfile } = useStore()
  const [saved, setSaved] = useState(false)
  const submit = (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); setProfile({ name: data.get('name'), email: data.get('email'), phone: data.get('phone') }); setSaved(true) }
  return <div className="page-content"><PageTitle eyebrow="YOUR ACCOUNT" title="Edit profile" description="Make sure we have the right details for you." /><div className="account-edit-layout"><AccountNav /><form className="form-card account-form" onSubmit={submit}><h2>Personal details</h2><label>Full name<input name="name" defaultValue={profile.name} required /></label><label>Email address<input name="email" type="email" defaultValue={profile.email} required /></label><label>Phone number<input name="phone" type="tel" defaultValue={profile.phone} /></label>{saved && <p className="form-success"><Check size={16} /> Your profile has been updated.</p>}<div className="form-actions"><Link to="/account" className="button button-outline">Cancel</Link><button className="button button-primary" type="submit">Save changes</button></div></form></div></div>
}

export function Addresses() {
  const { addresses, setAddresses } = useStore()
  const [adding, setAdding] = useState(false)
  const [saved, setSaved] = useState(false)
  const addAddress = (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); setAddresses((items) => [...items, { id: Date.now(), label: data.get('label'), name: data.get('name'), address: data.get('address'), city: data.get('city'), phone: data.get('phone') }]); setAdding(false); setSaved(true) }
  return <div className="page-content"><PageTitle eyebrow="YOUR ACCOUNT" title="Saved addresses" description="Manage the places where your good things can find you." action={!adding && <button className="button button-primary" type="button" onClick={() => { setAdding(true); setSaved(false) }}><Plus size={16} /> Add address</button>} /><div className="account-edit-layout"><AccountNav /><section className="address-list">{saved && <p className="form-success"><Check size={16} /> Address saved.</p>}{addresses.map((address) => <article className="form-card saved-address" key={address.id}><span className="address-label">{address.label}</span><strong>{address.name}</strong><span>{address.address}</span><span>{address.city}</span><span>{address.phone}</span><button className="remove-address" type="button" onClick={() => setAddresses((items) => items.filter((item) => item.id !== address.id))}>Remove</button></article>)}{adding && <form className="form-card account-form" onSubmit={addAddress}><h2>Add a new address</h2><label>Address label<input name="label" required placeholder="Home, work..." /></label><label>Full name<input name="name" required /></label><label>Street address<input name="address" required /></label><label>City and ZIP<input name="city" required /></label><label>Phone<input name="phone" type="tel" /></label><div className="form-actions"><button className="button button-outline" type="button" onClick={() => setAdding(false)}>Cancel</button><button className="button button-primary" type="submit">Save address</button></div></form>}</section></div></div>
}

export function ChangePassword() {
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const submit = (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); if (data.get('password') !== data.get('confirm')) { setError('Those passwords do not match. Please try again.'); setSaved(false); return } setError(''); setSaved(true); event.currentTarget.reset() }
  return <div className="page-content"><PageTitle eyebrow="YOUR ACCOUNT" title="Change password" description="Choose a password that helps keep your account safe." /><div className="account-edit-layout"><AccountNav /><form className="form-card account-form" onSubmit={submit}><h2>Set a new password</h2><label>Current password<input name="current" type="password" required minLength={8} /></label><label>New password<input name="password" type="password" required minLength={8} /></label><label>Confirm new password<input name="confirm" type="password" required minLength={8} /></label><small className="input-hint">Use at least 8 characters.</small>{error && <p className="form-error">{error}</p>}{saved && <p className="form-success"><Check size={16} /> Password updated successfully.</p>}<button className="button button-primary" type="submit">Update password</button></form></div></div>
}

export function AddReview() {
  const [rating, setRating] = useState(5)
  const [submitted, setSubmitted] = useState(false)
  const [review, setReview] = useState('')
  const submit = (event) => { event.preventDefault(); setSubmitted(true) }
  return <div className="page-content"><PageTitle eyebrow="SHARE THE LOVE" title="Write a review" description="Your honest thoughts help other shoppers find their next favorite thing." /><form className="form-card review-form" onSubmit={submit}><label>Which product are you reviewing?<select required defaultValue=""><option value="" disabled>Choose a product</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></label><fieldset className="rating-field"><legend>Your rating</legend><div className="rating-buttons">{[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" aria-label={`${star} star${star > 1 ? 's' : ''}`} aria-pressed={rating === star} onClick={() => setRating(star)}><Star size={29} fill={star <= rating ? 'currentColor' : 'none'} /></button>)}</div></fieldset><label>Your review<textarea value={review} onChange={(event) => setReview(event.target.value)} rows={5} required minLength={10} placeholder="What did you love about it? How are you using it?" /></label>{submitted && <p className="form-success"><Check size={16} /> Thank you! Your review has been saved in this demo.</p>}<button className="button button-primary" type="submit">Submit review <ArrowRight size={16} /></button></form></div>
}
