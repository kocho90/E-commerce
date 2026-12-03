import { useEffect, useState } from 'react'
import { PackagePlus, RefreshCw, Save } from 'lucide-react'
import { BACKEND_URL } from '../../Auth/authApi.js'

const token = () => localStorage.getItem('jwt_token') || localStorage.getItem('token')

async function request(path, options = {}) {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${token() || ''}`,
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || data.error || 'Unable to update your store.')
  return data
}

export default function MarketplaceDashboard() {
  const [inventory, setInventory] = useState([])
  const [categories, setCategories] = useState([])
  const [stock, setStock] = useState({})
  const [form, setForm] = useState({ name: '', description: '', category: '', productType: 'physical', price: '', quantity: '0', imageUrl: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = async () => {
    setError('')
    try {
      const [inventoryData, categoryData] = await Promise.all([
        request('/api/inventory'),
        request('/api/categories'),
      ])
      const records = inventoryData.inventory || []
      setInventory(records)
      setStock(Object.fromEntries(records.filter((item) => item.productId).map((item) => [item.productId._id, item.quantity])))
      setCategories(categoryData.categories || [])
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  const createProduct = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await request('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          quantity: Number(form.quantity),
          category: form.category || undefined,
        }),
      })
      setForm({ name: '', description: '', category: '', productType: 'physical', price: '', quantity: '0', imageUrl: '' })
      setNotice('Product added to your catalog.')
      await load()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const saveStock = async (productId) => {
    setError('')
    setNotice('')
    try {
      await request(`/api/inventory/${productId}`, { method: 'PUT', body: JSON.stringify({ quantity: Number(stock[productId]) }) })
      setNotice('Inventory updated.')
      await load()
    } catch (saveError) {
      setError(saveError.message)
    }
  }

  return (
    <main className="marketplace-seller">
      <header className="marketplace-seller-header">
        <div><p className="eyebrow">SELLER WORKSPACE</p><h1>Your store</h1><p>Manage your product listings and available stock.</p></div>
        <button className="button button-outline" type="button" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
      </header>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-success" role="status">{notice}</p>}
      <div className="marketplace-seller-grid">
        <form className="form-card marketplace-product-form" onSubmit={createProduct}>
          <h2><PackagePlus size={19} /> Add a product</h2>
          <label>Product name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required maxLength={160} /></label>
          <label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={4000} rows={4} /></label>
          <label>Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option value="">Uncategorized</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}</select></label>
          <label>Listing type<select value={form.productType} onChange={(event) => setForm({ ...form, productType: event.target.value })}><option value="physical">Physical good</option><option value="service">Service</option></select></label>
          <div className="form-two-col"><label>Price (KES)<input type="number" min="0" step="1" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label>{form.productType === 'physical' && <label>Starting stock<input type="number" min="0" step="1" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} required /></label>}</div>
          <label>Image URL<input type="url" value={form.imageUrl} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} /></label>
          <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add product'}</button>
        </form>
        <section className="marketplace-inventory">
          <div className="section-heading"><div><p className="eyebrow">CATALOG AND STOCK</p><h2>Inventory</h2></div><span>{inventory.length} products</span></div>
          {loading ? <p>Loading inventory…</p> : inventory.length ? <div className="marketplace-inventory-list">{inventory.map((item) => item.productId && <article className="marketplace-inventory-row" key={item._id}><div><strong>{item.productId.name}</strong><span>KES {Number(item.productId.price).toLocaleString('en-KE')}</span></div><label>Available<input type="number" min="0" step="1" value={stock[item.productId._id] ?? item.quantity} onChange={(event) => setStock({ ...stock, [item.productId._id]: event.target.value })} /></label><button className="icon-button" type="button" title="Save stock" aria-label={`Save stock for ${item.productId.name}`} onClick={() => saveStock(item.productId._id)}><Save size={17} /></button></article>)}</div> : <div className="empty-state"><h2>No products yet</h2><p>Add your first product to begin selling.</p></div>}
        </section>
      </div>
      <style>{`.marketplace-seller{max-width:1180px;margin:0 auto;padding:36px 28px 72px}.marketplace-seller-header{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:28px}.marketplace-seller-header h1{margin:4px 0;font-size:32px}.marketplace-seller-header p:last-child{margin:4px 0;color:#58635f}.marketplace-seller-grid{display:grid;grid-template-columns:minmax(280px,.8fr) minmax(0,1.2fr);gap:24px;align-items:start}.marketplace-product-form{display:grid;gap:16px}.marketplace-product-form h2{display:flex;gap:8px;align-items:center;margin:0}.marketplace-inventory .section-heading{margin-bottom:14px}.marketplace-inventory .section-heading h2{margin:0}.marketplace-inventory-list{border-top:1px solid #dfe4df}.marketplace-inventory-row{display:grid;grid-template-columns:minmax(0,1fr) 120px 38px;align-items:center;gap:14px;padding:14px 0;border-bottom:1px solid #dfe4df}.marketplace-inventory-row>div{display:grid;gap:4px}.marketplace-inventory-row>div span{font-size:13px;color:#58635f}.marketplace-inventory-row label{display:grid;gap:4px;font-size:12px}.marketplace-inventory-row input{width:100%;min-width:0}.icon-button{width:36px;height:36px;display:grid;place-items:center;background:transparent;border:1px solid #cbd4ce;border-radius:4px;cursor:pointer}@media(max-width:760px){.marketplace-seller{padding:24px 16px 48px}.marketplace-seller-grid{grid-template-columns:1fr}.marketplace-seller-header{flex-direction:column}.marketplace-inventory-row{grid-template-columns:minmax(0,1fr) 88px 36px}}`}</style>
    </main>
  )
}
