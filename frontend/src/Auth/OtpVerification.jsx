import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import axios from 'axios';
import { BACKEND_URL, dashboardPathForRole } from './authApi';

export default function OtpVerification() {
  const [otp, setOtp] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  
  // Retrieve the email passed from the Login or Register page
  const email = location.state?.email || sessionStorage.getItem('pending_otp_email');

  useEffect(() => {
    // If someone navigates to /otp-verification directly without logging in, send them back
    if (!email) {
      navigate('/login');
    }
  }, [email, navigate]);

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${BACKEND_URL}/api/auth/verify-otp`, {
        email,
        otp,
      }, {
        withCredentials: true,
        // NEW: This header tells Ngrok to skip the HTML warning page so the cookie isn't blocked
        headers: {
          'ngrok-skip-browser-warning': 'true'
        }
      });

      const data = response.data;

      // Save the token exactly as the dashboard expects it 
      if (data.token) {
        localStorage.setItem('jwt_token', data.token);
        localStorage.setItem('token', data.token);
      }
      if (data.user) {
        localStorage.setItem('user_data', JSON.stringify(data.user));
        localStorage.setItem('carebox_user', JSON.stringify(data.user));
      }
      sessionStorage.removeItem('pending_otp_email');
      navigate(dashboardPathForRole(data.user?.role));
    } catch (error) {
      if (error.response) {
        // Server returned 4xx or 5xx status code
        alert(`Verification failed: ${error.response.data?.error || error.response.data?.message || 'Invalid code'}`);
      } else {
        alert("Could not connect to the server.");
      }
    }
  };

  if (!email) return null; // Prevent flicker before redirect

  return (
    <main className="auth-page">
      <section className="auth-card auth-card--centered">
        <div className="auth-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        </div>

        <p className="auth-eyebrow">ONE LAST STEP</p>
        <h2>Enter your verification code</h2>
        <p className="auth-description auth-code-description">
          We sent a 6-digit code to <br/><strong>{email}</strong>
        </p>

        <form onSubmit={handleVerifyOTP} className="auth-form">
          <input 
            className="auth-code"
            type="text" 
            placeholder="123456" 
            value={otp} 
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} // Restrict to numbers
            maxLength="6" 
            required 
            aria-label="6-digit verification code"
            autoComplete="one-time-code"
          />
          <button type="submit" className="auth-submit">
            Verify Code
          </button>
        </form>

        <p className="auth-switch">
          Didn't receive it or want to use a different account?{' '}
          <Link to="/login">
            Back to Login
          </Link>
        </p>
      </section>
    </main>
  );
}