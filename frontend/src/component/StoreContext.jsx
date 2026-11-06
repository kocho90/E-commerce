import { useCallback, useMemo, useState } from 'react'
import { StoreContext } from '../store/store.js'

export function StoreProvider({ children }) {
  const [cart, setCart] = useState([])
  const [orders, setOrders] = useState([])
  const [profile, setProfile] = useState({ name: 'Alex Morgan', email: 'alex@example.com', phone: '+1 (555) 010-2040' })
  const [addresses, setAddresses] = useState([{ id: 1, label: 'Home', name: 'Alex Morgan', address: '24 Market Street', city: 'Portland, OR 97205', phone: '+1 (555) 010-2040' }])

  const addToCart = useCallback((product, quantity = 1) => {
    setCart((items) => {
      const existing = items.find((item) => item.id === product.id)
      return existing
        ? items.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item)
        : [...items, { ...product, quantity }]
    })
  }, [])
  const updateQuantity = useCallback((id, quantity) => setCart((items) => quantity < 1 ? items.filter((item) => item.id !== id) : items.map((item) => item.id === id ? { ...item, quantity } : item)), [])
  const placeOrder = useCallback((details) => {
    const order = { id: `ORD-${Date.now().toString().slice(-6)}`, items: cart, details, status: 'Confirmed', date: new Date().toLocaleDateString() }
    setOrders((items) => [order, ...items])
    setCart([])
    return order
  }, [cart])

  const value = useMemo(() => ({
    cart, orders, profile, addresses, setProfile, setAddresses, addToCart, updateQuantity, placeOrder,
    cartCount: cart.reduce((total, item) => total + item.quantity, 0),
    cartTotal: cart.reduce((total, item) => total + item.price * item.quantity, 0),
  }), [cart, orders, profile, addresses, addToCart, updateQuantity, placeOrder])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
