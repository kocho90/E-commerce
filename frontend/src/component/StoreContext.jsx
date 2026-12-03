import { useCallback, useEffect, useMemo, useState } from 'react'
import { StoreContext } from '../store/store.js'
import { BACKEND_URL } from '../Auth/authApi.js'

const token = () => localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token') || localStorage.getItem('token')

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {})
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (token()) headers.set('Authorization', `Bearer ${token()}`)
  const response = await fetch(`${BACKEND_URL}${path}`, { ...options, headers })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || data.error || 'The store service is unavailable.')
  return data
}

function mapProduct(product) {
  return {
    ...product,
    id: String(product._id || product.id),
    category: typeof product.category === 'object' ? product.category?.name || 'Uncategorized' : product.category || 'Uncategorized',
    rating: product.rating || 0,
    reviews: product.reviews || 0,
    color: product.color || '#e8d8c6',
    icon: product.icon || '□',
  }
}

function mapOrder(order) {
  return {
    ...order,
    id: String(order._id),
    items: order.items.map((item) => ({
      id: String(item.productId?._id || item.productId),
      name: item.name,
      price: item.unitPrice,
      quantity: item.quantity,
      imageUrl: item.productId?.imageUrl,
      icon: '□',
      color: '#e8d8c6',
    })),
    details: {
      ...order.shippingAddress,
      email: order.shippingAddress?.email || '',
    },
    date: new Date(order.createdAt).toLocaleDateString(),
  }
}

function mapCart(cart) {
  return (cart?.items || []).filter((item) => item.productId).map((item) => ({
    ...mapProduct(item.productId),
    quantity: item.quantity,
  }))
}

function readWishlist() {
  try {
    const saved = JSON.parse(localStorage.getItem('kocho-wishlist') || '[]')
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
  } catch (error) {
    console.error('Could not read the saved wishlist.', error)
    return []
  }
}

export function StoreProvider({ children }) {
  const [cart, setCart] = useState([])
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [productsError, setProductsError] = useState('')
  const [categoriesError, setCategoriesError] = useState('')
  const [wishlist, setWishlist] = useState(readWishlist)
  const [profile, setProfile] = useState({ name: 'Alex Morgan', email: 'alex@example.com', phone: '+1 (555) 010-2040' })
  const [addresses, setAddresses] = useState([{ id: 1, label: 'Home', name: 'Alex Morgan', address: '24 Market Street', city: 'Portland, OR 97205', phone: '+1 (555) 010-2040' }])

  useEffect(() => {
    apiRequest('/api/products?limit=100')
      .then((data) => setProducts((data.items || []).map(mapProduct)))
      .catch((error) => setProductsError(error.message))
      .finally(() => setProductsLoading(false))
    apiRequest('/api/categories')
      .then((data) => setCategories(data.categories || []))
      .catch((error) => setCategoriesError(error.message))
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('kocho-wishlist', JSON.stringify(wishlist))
    } catch (error) {
      console.error('Could not save the wishlist.', error)
    }
  }, [wishlist])

  const toggleWishlist = useCallback((productId) => {
    const id = String(productId)
    setWishlist((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])
  }, [])

  useEffect(() => {
    const refreshAccount = () => {
      if (!token()) return
      Promise.allSettled([
        apiRequest('/api/cart'),
        apiRequest('/api/orders'),
        apiRequest('/api/customers/me'),
      ]).then(([cartResult, orderResult, profileResult]) => {
        if (cartResult.status === 'fulfilled') setCart(mapCart(cartResult.value.cart))
        if (orderResult.status === 'fulfilled') setOrders((orderResult.value.orders || []).map(mapOrder))
        if (profileResult.status === 'fulfilled' && profileResult.value.customer) {
          const customer = profileResult.value.customer
          setProfile({ name: customer.name, email: customer.email, phone: customer.phone || '' })
          setAddresses((customer.addresses || []).map((address, index) => ({ ...address, id: address._id || index })))
        }
      })
    }
    refreshAccount()
    window.addEventListener('auth:changed', refreshAccount)
    return () => window.removeEventListener('auth:changed', refreshAccount)
  }, [])

  const addToCart = useCallback((product, quantity = 1) => {
    const productId = product.id || product._id
    setCart((items) => {
      const existing = items.find((item) => item.id === productId)
      return existing
        ? items.map((item) => item.id === productId ? { ...item, quantity: item.quantity + quantity } : item)
        : [...items, { ...product, id: productId, quantity }]
    })
    if (token()) apiRequest('/api/cart/items', { method: 'POST', body: JSON.stringify({ productId, quantity }) })
      .then((data) => setCart(mapCart(data.cart))).catch(() => {})
  }, [])
  const updateQuantity = useCallback((id, quantity) => {
    setCart((items) => quantity < 1 ? items.filter((item) => item.id !== id) : items.map((item) => item.id === id ? { ...item, quantity } : item))
    if (token()) {
      const path = quantity < 1 ? `/api/cart/items/${id}` : `/api/cart/items/${id}`
      apiRequest(path, quantity < 1 ? { method: 'DELETE' } : { method: 'PATCH', body: JSON.stringify({ quantity }) })
        .then((data) => setCart(mapCart(data.cart))).catch(() => {})
    }
  }, [])
  const placeOrder = useCallback(async (details) => {
    if (!token()) throw new Error('Sign in before placing your order.')
    const data = await apiRequest('/api/orders/checkout', {
      method: 'POST',
      body: JSON.stringify({ shippingAddress: details }),
    })
    const order = mapOrder(data.order)
    setOrders((items) => [order, ...items])
    setCart([])
    return order
  }, [])

  const refreshOrders = useCallback(async () => {
    const data = await apiRequest('/api/orders')
    const nextOrders = (data.orders || []).map(mapOrder)
    setOrders(nextOrders)
    return nextOrders
  }, [])

  const saveProfile = useCallback((nextProfile) => {
    setProfile(nextProfile)
    if (token()) apiRequest('/api/customers/me', { method: 'PATCH', body: JSON.stringify(nextProfile) }).catch(() => {})
  }, [])

  const saveAddresses = useCallback((update) => {
    setAddresses((current) => {
      const next = typeof update === 'function' ? update(current) : update
      if (token()) {
        const addressesPayload = next.map(({ label, name, address, city, phone }) => ({ label, name, address, city, phone }))
        apiRequest('/api/customers/me', { method: 'PATCH', body: JSON.stringify({ addresses: addressesPayload }) }).catch(() => {})
      }
      return next
    })
  }, [])

  const value = useMemo(() => ({
    products, categories, productsLoading, productsError, categoriesError, wishlist, toggleWishlist,
    cart, orders, profile, addresses, setProfile: saveProfile, setAddresses: saveAddresses, addToCart, updateQuantity, placeOrder, refreshOrders,
    cartCount: cart.reduce((total, item) => total + item.quantity, 0),
    wishlistCount: wishlist.length,
    cartTotal: cart.reduce((total, item) => total + item.price * item.quantity, 0),
  }), [products, categories, productsLoading, productsError, categoriesError, wishlist, toggleWishlist, cart, orders, profile, addresses, saveProfile, saveAddresses, addToCart, updateQuantity, placeOrder, refreshOrders])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
