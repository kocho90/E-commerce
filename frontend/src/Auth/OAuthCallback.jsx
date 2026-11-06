import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BACKEND_URL, dashboardPathForRole } from './authApi';

export default function OAuthCallback() {
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const exchangeStarted = useRef(false);

  useEffect(() => {
    let active = true;

    const exchangeSession = async () => {
      if (exchangeStarted.current) {
        return;
      }
      exchangeStarted.current = true;

      try {
        const callbackUrl = new URL(window.location.href);
        const code = callbackUrl.searchParams.get('code');
        callbackUrl.searchParams.delete('code');
        window.history.replaceState(
          {},
          document.title,
          `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`,
        );

        const response = await fetch(`${BACKEND_URL}/api/auth/session`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(code ? { code } : {}),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok || !data.token || !data.user) {
          throw new Error(data.message || 'Social sign-in could not be completed.');
        }

        localStorage.setItem('jwt_token', data.token);
        localStorage.setItem('token', data.token);
        localStorage.setItem('user_data', JSON.stringify(data.user));
        localStorage.setItem('carebox_user', JSON.stringify(data.user));

        if (active) {
          navigate(dashboardPathForRole(data.user.role), { replace: true });
        }
      } catch (exchangeError) {
        if (active) {
          setError(exchangeError.message || 'Social sign-in could not be completed.');
        }
      }
    };

    exchangeSession();
    return () => {
      active = false;
    };
  }, [navigate]);

  return (
    <main className="auth-page">
      <section className="auth-card auth-card--centered auth-callback">
      {error ? (
        <>
          <div className="auth-icon" aria-hidden="true">!</div>
          <p className="auth-eyebrow">LET'S TRY AGAIN</p>
          <h2>Sign-in could not be completed</h2>
          <p className="auth-description" role="alert">{error}</p>
          <Link className="auth-callback-link" to="/login">Return to sign in</Link>
        </>
      ) : (
        <p className="auth-description" role="status">Completing sign-in…</p>
      )}
      </section>
    </main>
  );
}
