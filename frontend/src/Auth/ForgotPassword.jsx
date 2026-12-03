import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { BACKEND_URL } from './authApi';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || 'Unable to request a reset.');
      setMessage(data.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card auth-card--centered">
        <Link to="/login" className="auth-brand auth-brand-centered"><span className="auth-brand-mark">K</span> KOCHO<span className="auth-brand-dot">.</span></Link>
        <p className="auth-eyebrow">ACCOUNT RECOVERY</p>
        <h2>Forgot your password?</h2>
        <p className="auth-description">Enter your registered email address and we’ll help you reset your password.</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="forgot-email">Email address</label>
          <div className="auth-input-wrap"><Mail size={18} aria-hidden="true" /><input id="forgot-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required /></div>
          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-success" role="status">{message}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Sending...' : 'Send Reset Link'}</button>
        </form>
        <p className="auth-switch"><Link to="/login">Back to Sign In</Link></p>
      </section>
    </main>
  );
}
