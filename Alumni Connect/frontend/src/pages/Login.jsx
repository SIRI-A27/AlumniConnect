import { useEffect, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    // Handle OAuth redirect
    const token = searchParams.get('token');
    const role = searchParams.get('role');
    const user = searchParams.get('user');
    const userId = searchParams.get('userId');
    const oauthError = searchParams.get('error');

    if (token && role && user && userId) {
      localStorage.setItem('alumni_connect_token', token);
      localStorage.setItem('alumni_connect_user_role', role);
      localStorage.setItem('alumni_connect_user', user);
      localStorage.setItem('alumni_connect_user_id', userId);
      navigate('/dashboard', { replace: true });
      return;
    }

    if (oauthError) {
      const oauthErrorMessages = {
        auth_error: 'LinkedIn authentication failed. Please try again.',
        no_user: 'LinkedIn login did not return your profile. Please retry and allow permissions.',
        login_error: 'LinkedIn sign-in succeeded but session setup failed. Please try again.',
      };
      setError(oauthErrorMessages[oauthError] || 'OAuth login failed. Please try again.');
    }

    if (localStorage.getItem('alumni_connect_token')) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate, searchParams]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Login failed');
      localStorage.setItem('alumni_connect_token', data.token);
      localStorage.setItem('alumni_connect_user_role', data.user.role);
      localStorage.setItem('alumni_connect_user', data.user?.name || data.user?.email || 'Alumni Member');
      localStorage.setItem('alumni_connect_user_id', data.user.id);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = 'http://localhost:5000/api/oauth/google';
  };

  const handleLinkedInLogin = () => {
    window.location.href = 'http://localhost:5000/api/oauth/linkedin';
  };

  return (
    <div className="page-container">
      <div className="card auth-panel hero-section">
        <h1>Welcome back</h1>
        <p className="muted">Sign in to access alumni network features.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="message-error">{error}</p>}
          <button className="button" type="submit" style={{ marginTop: 24, width: '100%' }}>
            Login
          </button>
        </form>

        <div style={{ margin: '24px 0', textAlign: 'center', position: 'relative' }}>
          <div style={{ borderTop: '1px solid #e1e5e9', position: 'absolute', top: '50%', left: 0, right: 0 }}></div>
          <span style={{ background: 'white', padding: '0 16px', color: '#6b7280', fontSize: '14px' }}>
            Or continue with
          </span>
        </div>

        <button
          onClick={handleGoogleLogin}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            background: 'white',
            color: '#374151',
            fontSize: '14px',
            fontWeight: '500',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'all 0.2s',
          }}
          onMouseOver={(e) => {
            e.target.style.background = '#f9fafb';
            e.target.style.borderColor = '#9ca3af';
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'white';
            e.target.style.borderColor = '#d1d5db';
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Continue with Google
        </button>

        <button
          onClick={handleLinkedInLogin}
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '1px solid #0a66c2',
            borderRadius: '8px',
            background: '#0a66c2',
            color: 'white',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            transition: 'all 0.2s',
            marginTop: '12px'
          }}
          onMouseOver={(e) => {
            e.target.style.background = '#004182';
            e.target.style.borderColor = '#004182';
          }}
          onMouseOut={(e) => {
            e.target.style.background = '#0a66c2';
            e.target.style.borderColor = '#0a66c2';
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
          Continue with LinkedIn
        </button>

        <p className="auth-footer-link">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
