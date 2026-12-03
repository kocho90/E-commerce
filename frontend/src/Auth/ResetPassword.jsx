import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BACKEND_URL } from './authApi';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || 'Unable to reset password.');
      navigate('/login', { replace: true });
    } catch (resetError) {
      setError(resetError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card auth-card--centered">
        <Link to="/login" className="auth-brand auth-brand-centered"><span className="auth-brand-mark">K</span> KOCHO<span className="auth-brand-dot">.</span></Link>
        <p className="auth-eyebrow">CREATE A NEW PASSWORD</p>
        <h2>Reset password</h2>
        <p className="auth-description">Choose a strong password you haven’t used before.</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label htmlFor="reset-password">New password</label>
          <input id="reset-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required />
          <label htmlFor="reset-confirm-password">Confirm password</label>
          <input id="reset-confirm-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" required />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? 'Updating...' : 'Reset Password'}</button>
        </form>
      </section>
    </main>
  );
}
