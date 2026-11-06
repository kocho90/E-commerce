import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // In a full production app, you would save a JWT token here
        alert("Login successful!");
        navigate('/dashboard'); // Sends them to the protected page
      } else {
        alert(`Login failed: ${data.message}`);
      }
    } catch (error) {
      console.error("Failed to connect to server:", error);
      alert("Could not connect to the server. Make sure your Node backend is running!");
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-layout">
        <section className="auth-story" aria-label="Welcome to Kocho">
          <Link to="/" className="auth-brand"><span className="auth-brand-mark">K</span> Kocho<span className="auth-brand-dot">.</span></Link>
          <p className="auth-eyebrow">A LITTLE JOY, DELIVERED</p>
          <h1>Find something lovely for your everyday.</h1>
          <p className="auth-story-copy">Thoughtful finds for your home, your desk, and all the little moments in between.</p>
          <div className="auth-story-note"><span>✦</span><p><strong>Good things are waiting.</strong><br />Sign in and pick up right where you left off.</p></div>
        </section>

        <section className="auth-card">
          <p className="auth-eyebrow">WELCOME BACK</p>
          <h2>Sign in to Kocho</h2>
          <p className="auth-description">Your next favourite find is just around the corner.</p>
          <form onSubmit={handleLogin} className="auth-form">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button type="submit" className="auth-submit">Sign in <span aria-hidden="true">→</span></button>
          </form>
          <p className="auth-switch">New to Kocho? <Link to="/register">Create an account</Link></p>
        </section>
      </div>
    </main>
  );
}
