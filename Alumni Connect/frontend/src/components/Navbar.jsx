import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Navbar({ theme, toggleTheme }) {
  const navigate = useNavigate();
  const token = localStorage.getItem('alumni_connect_token');
  const role = localStorage.getItem('alumni_connect_user_role');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const logout = () => {
    localStorage.removeItem('alumni_connect_token');
    localStorage.removeItem('alumni_connect_user_role');
    localStorage.removeItem('alumni_connect_user');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="brand">Alumni <span>Connect</span></div>
      <div className="navbar-links">
        {token ? (
          <> 
            <Link to="/dashboard">Dashboard</Link>
            {role !== 'student' && <Link to="/alumni">Alumni</Link>}
            {role !== 'student' && <Link to="/events">Events</Link>}
            {role === 'alumni' && <Link to="/donations">Donations</Link>}
            <Link to="/community">Community</Link>
            {(role === 'student' || role === 'alumni') && <Link to="/mentorship">Mentorship</Link>}
            {role === 'admin' && <Link to="/admin">Admin</Link>}
            {role === 'teacher' && <Link to="/teacher">Teacher Chat</Link>}
            <button className="button-outline" type="button" onClick={toggleTheme}>
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
            <div className="navbar-menu" ref={menuRef}>
              <button className="button menu-trigger" type="button" onClick={() => setMenuOpen((v) => !v)}>
                Account
              </button>
              {menuOpen && (
                <div className="menu-panel">
                  <Link to="/profile" onClick={() => setMenuOpen(false)}>Profile</Link>
                  <Link to="/faqs" onClick={() => setMenuOpen(false)}>FAQs</Link>
                  <Link to="/notifications" onClick={() => setMenuOpen(false)}>Notifications</Link>
                  <button
                    className="button-outline"
                    type="button"
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}
