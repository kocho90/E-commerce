import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { BACKEND_URL } from '../../Auth/authApi.js'
import { useStore } from '../../store/store.js'

const money = (amount) => `KES ${Number(amount).toLocaleString('en-KE', { maximumFractionDigits: 2 })}`

function normalizePhone(value) {
	const digits = String(value || '').replace(/\D/g, '')
	if (digits.startsWith('254')) return digits
	if (digits.startsWith('0')) return `254${digits.slice(1)}`
	return `254${digits}`
}

async function postJson(path, body) {
	const response = await fetch(`${BACKEND_URL}${path}`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${localStorage.getItem('jwt_token') || localStorage.getItem('token') || ''}`,
		},
		body: JSON.stringify(body),
	})
	const data = await response.json().catch(() => ({}))
	if (!response.ok) throw new Error(data.message || data.error || 'Checkout could not be completed.')
	return data
}

export default function Checkout() {
	const { cart, cartTotal, placeOrder } = useStore()
	const navigate = useNavigate()
	const [error, setError] = useState('')
	const [busy, setBusy] = useState(false)
	const [pendingOrder, setPendingOrder] = useState(null)
	const hasPhysicalItems = cart.some((item) => item.productType !== 'service')
	const shipping = !hasPhysicalItems || cartTotal >= 5000 || cartTotal === 0 ? 0 : 300

	const submit = async (event) => {
		event.preventDefault()
		if (busy) return
		setBusy(true)
		setError('')
		try {
			const formData = new FormData(event.currentTarget)
			const phone = normalizePhone(formData.get('phone'))
			if (!/^254[17]\d{8}$/.test(phone)) throw new Error('Enter a valid Kenyan mobile number for M-Pesa.')
			let order = pendingOrder
			if (!order) {
				if (!cart.length) throw new Error('Your bag is empty. Add items before checking out.')
				order = await placeOrder({
					name: formData.get('name'),
					email: formData.get('email'),
					phone,
					  address: hasPhysicalItems ? formData.get('address') : 'Service delivery',
					  city: hasPhysicalItems ? formData.get('city') : 'Online',
				})
				setPendingOrder(order)
			}
			const result = await postJson(`/api/payments/${order.id}/mpesa`, { phone })
			navigate(`/orders/${order.id}`, { state: { paymentMessage: result.message } })
		} catch (checkoutError) {
			setError(checkoutError.message)
		} finally {
			setBusy(false)
		}
	}

	return (
		<div className="page-content">
			<div className="page-title-row"><div><p className="eyebrow">ALMOST YOURS</p><h1 className="page-title">Checkout</h1><p className="page-description">Pay securely with an M-Pesa prompt on your phone.</p></div></div>
			{!localStorage.getItem('jwt_token') && !localStorage.getItem('token') && <div className="inline-notice">Please <Link to="/login">sign in</Link> before checking out.</div>}
			<form className="checkout-layout" onSubmit={submit}>
				<section className="form-card checkout-form">
					<h2>Contact information</h2>
					<label>Email address<input name="email" type="email" required placeholder="you@example.com" /></label>
					<h2>Shipping address</h2>
					<label>Full name<input name="name" required placeholder="Your name" /></label>
					<label>Phone number for M-Pesa<input name="phone" type="tel" required placeholder="0712 345 678" /></label>
					  {hasPhysicalItems && <><label>Street address<input name="address" required placeholder="Street and building" /></label><label>Town or city<input name="city" required placeholder="Nairobi" /></label></>}
					<h2>Payment</h2>
					<div className="payment-placeholder"><span>▣</span><div><strong>M-Pesa STK Push</strong><small>Approve the payment request on your phone.</small></div><span className="demo-pill">KES</span></div>
					{error && <p className="form-error" role="alert">{error}</p>}
					<button className="button button-primary" type="submit" disabled={busy || (!cart.length && !pendingOrder)}>{busy ? 'Starting payment…' : pendingOrder ? 'Retry M-Pesa prompt' : 'Place order and pay'} <ArrowRight size={16} /></button>
				</section>
				<aside className="order-summary"><h2>Your order</h2>{cart.map((item) => <div className="checkout-item" key={item.id}><span>{item.name} <small>× {item.quantity}</small></span><strong>{money(item.price * item.quantity)}</strong></div>)}<div><span>Subtotal</span><strong>{money(cartTotal)}</strong></div><div><span>Shipping</span><strong>{shipping === 0 ? 'Free' : money(shipping)}</strong></div><div className="summary-total"><span>Total</span><strong>{money(cartTotal + shipping)}</strong></div></aside>
			</form>
		</div>
	)
}
