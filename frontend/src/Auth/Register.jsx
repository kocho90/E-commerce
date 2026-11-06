import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        alert("Registration successful! You can now log in.");
        navigate('/login');
      } else {
        alert(`Registration failed: ${data.message}`);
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
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type="password"
              placeholder="Create a secure password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
            <button type="submit" className="auth-submit">Create account <span aria-hidden="true">→</span></button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </section>
      </div>
    </main>
  );
}
