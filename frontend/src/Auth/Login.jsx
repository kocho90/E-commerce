import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { BACKEND_URL, dashboardPathForRole } from './authApi';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        const storage = rememberMe ? localStorage : sessionStorage;
        localStorage.removeItem('jwt_token');
        sessionStorage.removeItem('jwt_token');
        storage.setItem('jwt_token', data.token);
        localStorage.removeItem('user_data');
        sessionStorage.removeItem('user_data');
        storage.setItem('user_data', JSON.stringify(data.user || data.staff));
        window.dispatchEvent(new Event('auth:changed'));
        navigate(dashboardPathForRole((data.user || data.staff)?.role) || '/', { replace: true });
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
        <section className="auth-card auth-login-card">
          <Link to="/login" className="auth-card-brand" aria-label="Kocho E-Commerce">
            <span className="auth-brand-mark">K</span>
            <span className="auth-card-brand-copy"><strong>KOCHO</strong><small>E-COMMERCE</small></span>
          </Link>
          <p className="auth-eyebrow">KOCHO – SMARTER SHOPPING STARTS HERE</p>
          <h2>Welcome Back to Kocho!</h2>
          <p className="auth-description">Sign in to your account and enjoy a smarter, easier shopping experience.</p>
          <form onSubmit={handleLogin} className="auth-form">
            <label htmlFor="login-email">Email address</label>
            <div className="auth-input-wrap"><Mail size={18} aria-hidden="true" />
            <input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required />
            </div>
            <label htmlFor="login-password">Password</label>
            <div className="auth-input-wrap"><LockKeyhole size={18} aria-hidden="true" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required />
            <button className="password-toggle" type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
            </div>
            <div className="auth-options">
              <label className="remember-option"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} /> Remember Me</label>
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button type="submit" className="auth-submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign In'} <span aria-hidden="true">→</span></button>
          </form>
          <p className="auth-switch">New to Kocho? <Link to="/register">Create an account</Link></p>
        </section>
      </div>
    </main>
  );
}
