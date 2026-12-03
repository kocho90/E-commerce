import { useEffect, useState } from 'react'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import { BACKEND_URL } from '../../Auth/authApi.js'

async function request(path, options = {}) {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: `Bearer ${localStorage.getItem('jwt_token') || localStorage.getItem('token') || ''}`,
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || data.error || 'Unable to load marketplace administration.')
  return data
}

export default function MarketplaceDashboard() {
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [updating, setUpdating] = useState('')

  const load = async () => {
    setError('')
    try {
      const [orderData, productData, customerData] = await Promise.all([
        request('/api/orders'),
        request('/api/products?limit=100'),
        request('/api/customers'),
      ])
      setOrders(orderData.orders || [])
      setProducts(productData.items || [])
      setCustomers(customerData.customers || [])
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

  const updateStatus = async (order, status) => {
    setUpdating(String(order._id))
    setNotice('')
    setError('')
    try {
      await request(`/api/orders/${order._id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
      setNotice(`Order ${String(order._id).slice(-8)} updated to ${status}.`)
      await load()
    } catch (updateError) {
      setError(updateError.message)
    } finally {
      setUpdating('')
    }
  }

  return (
    <main className="marketplace-admin">
      <header className="marketplace-admin-header"><div><p className="eyebrow">SUPER ADMIN</p><h1><ShieldCheck size={26} /> Marketplace</h1><p>Platform-wide catalog, customer, and fulfillment oversight.</p></div><button className="button button-outline" type="button" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button></header>
      {error && <p className="form-error" role="alert">{error}</p>}{notice && <p className="form-success" role="status">{notice}</p>}
      <section className="marketplace-admin-stats"><div><span>Active products</span><strong>{products.length}</strong></div><div><span>Customer profiles</span><strong>{customers.length}</strong></div><div><span>Total orders</span><strong>{orders.length}</strong></div><div><span>Needs attention</span><strong>{orders.filter((order) => ['pending', 'confirmed', 'shipped'].includes(order.status)).length}</strong></div></section>
      <section className="marketplace-admin-orders"><div className="section-heading"><div><p className="eyebrow">FULFILLMENT</p><h2>Recent orders</h2></div></div>{loading ? <p>Loading marketplace data…</p> : orders.length ? <div className="marketplace-admin-table"><div className="marketplace-admin-row marketplace-admin-row-head"><span>Order</span><span>Placed</span><span>Amount</span><span>Status</span><span>Update</span></div>{orders.map((order) => <article className="marketplace-admin-row" key={order._id}><strong>#{String(order._id).slice(-8)}</strong><span>{new Date(order.createdAt).toLocaleDateString()}</span><span>KES {Number(order.total).toLocaleString('en-KE')}</span><span className="order-status-text">{order.status} · {order.paymentStatus || 'unpaid'}</span><select aria-label={`Update order ${String(order._id).slice(-8)} status`} value={order.status} disabled={updating === String(order._id)} onChange={(event) => updateStatus(order, event.target.value)}><option value={order.status}>{order.status}</option>{['confirmed', 'shipped', 'delivered', 'cancelled'].filter((status) => status !== order.status).map((status) => <option key={status} value={status}>{status}</option>)}</select></article>)}</div> : <div className="empty-state"><h2>No orders yet</h2><p>Orders will appear here as customers check out.</p></div>}</section>
      <style>{`.marketplace-admin{max-width:1240px;margin:0 auto;padding:36px 28px 72px}.marketplace-admin-header{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin-bottom:26px}.marketplace-admin-header h1{display:flex;align-items:center;gap:10px;margin:4px 0;font-size:30px}.marketplace-admin-header p:last-child{margin:4px 0;color:#58635f}.marketplace-admin-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid #dfe4df;border-bottom:1px solid #dfe4df;margin-bottom:32px}.marketplace-admin-stats>div{padding:18px 20px;border-right:1px solid #dfe4df;display:grid;gap:6px}.marketplace-admin-stats>div:last-child{border:0}.marketplace-admin-stats span{font-size:13px;color:#58635f}.marketplace-admin-stats strong{font-size:25px}.marketplace-admin-orders h2{margin:0}.marketplace-admin-table{border-top:1px solid #dfe4df}.marketplace-admin-row{display:grid;grid-template-columns:1.1fr 1fr 1fr 1.2fr 150px;align-items:center;gap:14px;padding:13px 10px;border-bottom:1px solid #dfe4df;font-size:14px}.marketplace-admin-row-head{font-size:11px;text-transform:uppercase;color:#58635f;font-weight:700}.marketplace-admin-row select{min-width:0}.order-status-text{text-transform:capitalize}@media(max-width:760px){.marketplace-admin{padding:24px 16px 48px}.marketplace-admin-header{flex-direction:column}.marketplace-admin-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.marketplace-admin-stats>div:nth-child(2){border-right:0}.marketplace-admin-row{grid-template-columns:1fr 1fr;gap:8px}.marketplace-admin-row-head{display:none}}`}</style>
    </main>
  )
}
