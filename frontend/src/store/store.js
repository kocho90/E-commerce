import { createContext, useContext } from 'react'

export const StoreContext = createContext(null)

export const products = [
  { id: 'mug', name: 'Stoneware Coffee Mug', category: 'Home & Living', price: 18, rating: 4.8, reviews: 124, color: '#e8d8c6', icon: '☕', description: 'A handmade-feel ceramic mug for slow mornings and your favorite coffee.' },
  { id: 'tote', name: 'Everyday Canvas Tote', category: 'Accessories', price: 24, rating: 4.7, reviews: 89, color: '#d8e6d8', icon: '👜', description: 'A roomy, sturdy cotton tote made for errands, books, and everyday adventures.' },
  { id: 'lamp', name: 'Soft Glow Table Lamp', category: 'Home & Living', price: 56, rating: 4.9, reviews: 63, color: '#eee1c8', icon: '💡', description: 'Warm ambient lighting with a clean, timeless shape for a cozy corner.' },
  { id: 'notebook', name: 'Daily Notes Notebook', category: 'Stationery', price: 14, rating: 4.6, reviews: 51, color: '#dce4ef', icon: '📓', description: 'A smooth-paper notebook ready for plans, lists, and good ideas.' },
  { id: 'bottle', name: 'Insulated Water Bottle', category: 'Accessories', price: 32, rating: 4.8, reviews: 107, color: '#d9e7e8', icon: '🧴', description: 'A reusable bottle that keeps your drink cool throughout the day.' },
  { id: 'plant', name: 'Little Desk Plant', category: 'Home & Living', price: 22, rating: 4.5, reviews: 42, color: '#d9e5d2', icon: '🪴', description: 'An easy-care green companion to brighten your desk or bookshelf.' },
]

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used within StoreProvider')
  return store
}
