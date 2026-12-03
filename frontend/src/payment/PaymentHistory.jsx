import { useEffect, useState } from 'react'
import { BACKEND_URL } from '../Auth/authApi.js'

const money = (amount) => `KES ${Number(amount).toLocaleString('en-KE', { maximumFractionDigits: 2 })}`
const token = () => localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token') || localStorage.getItem('token')

export default function PaymentHistory({ orderId, onOrderUpdated, refreshKey }) {
	const [payments, setPayments] = useState([])
	const [error, setError] = useState('')

	useEffect(() => {
		let active = true
		let timer

		const loadHistory = async () => {
			try {
				const response = await fetch(`${BACKEND_URL}/api/payments/order/${orderId}/history`, {
					headers: { Authorization: `Bearer ${token() || ''}` },
				})
				const data = await response.json().catch(() => ({}))
				if (!response.ok) throw new Error(data.message || data.error || 'Unable to load payment history.')
				const nextPayments = data.payments || []
				if (!active) return
				setPayments(nextPayments)
				setError('')
				if (nextPayments.some((payment) => payment.status === 'paid')) {
					try {
						await onOrderUpdated()
					} catch (refreshError) {
						if (active) setError(refreshError.message)
					}
				}
				if (active && nextPayments.some((payment) => payment.status === 'pending')) {
					timer = window.setTimeout(loadHistory, 5000)
				}
			} catch (historyError) {
				if (active) setError(historyError.message)
			}
		}

		loadHistory()
		return () => {
			active = false
			window.clearTimeout(timer)
		}
	}, [orderId, onOrderUpdated, refreshKey])

	return (
		<div className="payment-history">
			<h3>Payment history</h3>
			{error && <p className="form-error" role="alert">{error}</p>}
			{!payments.length && !error && <p>No M-Pesa payment attempts yet.</p>}
			{payments.map((payment) => (
				<div className="payment-history-entry" key={payment._id || payment.reference}>
					<strong>{money(payment.amount)} · {payment.status}</strong>
					<small>{new Date(payment.createdAt).toLocaleString()}</small>
					{payment.receiptNumber && <small>Safaricom receipt: {payment.receiptNumber}</small>}
					{payment.status === 'failed' && payment.resultDescription && <small>{payment.resultDescription}</small>}
				</div>
			))}
		</div>
	)
}
