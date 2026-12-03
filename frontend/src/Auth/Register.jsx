import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BACKEND_URL } from './authApi';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('customer');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, phone, password, confirmPassword, role }),
      });

      const data = await response.json();

      if (response.ok) {
        alert('Registration successful! You can now sign in.');
        navigate('/login');
      } else {
        setError(data.message || data.error || 'Please try again.');
      }
    } catch (error) {
      console.error("Failed to connect to server:", error);
      setError('Could not connect to the server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <section className="auth-story" aria-label="Welcome to Kocho">
          <Link to="/" className="auth-brand"><span className="auth-brand-mark">K</span> Kocho<span className="auth-brand-dot">.</span></Link>
          <p className="auth-eyebrow">MAKE YOURSELF AT HOME</p>
          <h1>A little more lovely starts here.</h1>
          <p className="auth-story-copy">Create an account to save your favourite finds and make every visit feel like yours.</p>
          <div className="auth-story-note"><span>✦</span><p><strong>Your new favourite things await.</strong><br />Join our community of thoughtful shoppers.</p></div>
        </section>

        <section className="auth-card">
          <p className="auth-eyebrow">COME ON IN</p>
          <h2>Create your account</h2>
          <p className="auth-description">It only takes a moment to get started.</p>
          <form onSubmit={handleRegister} className="auth-form">
            <label htmlFor="register-name">Full name</label>
            <input id="register-name" type="text" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={160} />
            <label htmlFor="register-role">Account type</label>
            <select id="register-role" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="customer">Customer</option>
              <option value="seller">Seller</option>
            </select>
            <label htmlFor="register-email">Email address</label>
            <input
              id="register-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <label htmlFor="register-phone">Phone number</label>
            <input id="register-phone" type="tel" placeholder="+1 (555) 000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a secure password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
            <label htmlFor="register-confirm-password">Confirm password</label>
            <input id="register-confirm-password" type={showPassword ? 'text' : 'password'} placeholder="Repeat your password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required />
            <label className="password-visibility-label"><input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} /> Show passwords</label>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button type="submit" className="auth-submit" disabled={loading}>{loading ? 'Creating account...' : 'Create Account'} <span aria-hidden="true">→</span></button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </section>
      </div>
    </main>
  );
}
