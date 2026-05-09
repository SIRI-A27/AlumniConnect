
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ImageCarousel from '../components/ImageCarousel';
import SuccessStoriesCarousel from '../components/SuccessStoriesCarousel';

const stats = [
  { title: 'Verified Alumni', value: '1,250' },
  { title: 'Events Hosted', value: '18' },
  { title: 'Mentorship Matches', value: '320' },
  { title: 'Active Students', value: '2,400' },
];

const quickLinks = [
  { title: 'Explore Alumni', description: 'Find mentors by domain and company.', path: '/alumni' },
  // Hide events for students
  { title: 'Join Events', description: 'Register for workshops and networking sessions.', path: '/events', hideFor: 'student' },
  { title: 'Mentorship', description: 'Connect with alumni mentors.', path: '/mentorship' },
  { title: 'Community Feed', description: 'Read alumni updates and share your wins.', path: '/community' },
];

export default function Dashboard() {
  const [name, setName] = useState('');
  const [donors, setDonors] = useState([
    { name: 'Abhay', createdAt: new Date(Date.now() - 86400000).toISOString(), amount: '$500' },
    { name: 'Harshi', createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), amount: '$250' },
    { name: 'Vivansh', createdAt: new Date(Date.now() - 86400000 * 3).toISOString(), amount: '$100' }
  ]);
  const role = localStorage.getItem('alumni_connect_user_role');
  // Hide events for students
  const visibleLinks = quickLinks.filter((link) => !(role === 'student' && (link.path === '/alumni' || link.hideFor === 'student')));

  useEffect(() => {
    setName(localStorage.getItem('alumni_connect_user') || 'Alumni Member');
  }, []);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/donations/recent');
        const data = await res.json().catch(() => []);
        if (!res.ok) throw new Error(data?.message || 'Failed to load donors');
        if (!alive) return;
        if (Array.isArray(data) && data.length > 0) {
          setDonors(data);
        }
      } catch {
        if (!alive) return;
        // Keep sample donors on error
      }
    };

    load();
    const id = setInterval(load, 8000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="dash2-root">
      <div className="dash2-bg" aria-hidden="true" />
      <div className="dash2-blob dash2-blob-1" aria-hidden="true" />
      <div className="dash2-blob dash2-blob-2" aria-hidden="true" />

      <div className="page-container dash2-container">
        <div className="card hero-section dash2-hero">
          <div className="dash2-hero-grid">
            <div>
              <p className="dash2-kicker">Your alumni hub</p>
              <h1 className="dash2-title">Welcome back, {name}</h1>
              <p className="muted dash2-subtitle">
                Explore alumni profiles, upcoming events, and mentorship opportunities.
              </p>
              <div className="dash2-cta">
                <Link to="/community" className="button">Community</Link>
                <Link to="/events" className="button-outline">Events</Link>
                <Link to="/profile" className="button-outline">Profile</Link>
              </div>
            </div>

            <div className="dash2-visual">
              <div className="dash2-visual-glow" aria-hidden="true" />
              <ImageCarousel className="dash2-visual-img" />
            </div>
          </div>

          <div className="stats-grid dash2-stats">
            {stats.map((item) => (
              <div key={item.title} className="stat-card dash2-stat-card">
                <h3 className="section-title">{item.title}</h3>
                <p className="stat-value">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="dash2-section-head">
          <h2 style={{ margin: 0 }}>Quick actions</h2>
          <p className="muted" style={{ margin: '8px 0 0' }}>Jump into the most used areas.</p>
        </div>

        <div className="grid grid-3 dash2-links">
          {visibleLinks.map((item) => (
            <div key={item.title} className="card dash2-link-card">
              <h3 style={{ marginBottom: 8 }}>{item.title}</h3>
              <p className="muted">{item.description}</p>
              <Link to={item.path} className="button-outline dash2-link-btn">Open</Link>
            </div>
          ))}
        </div>

        <div className="card" style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <h2 style={{ margin: 0 }}>Recent Donors</h2>
          </div>
          <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
            {donors.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>No recent donations yet.</p>
            ) : (
              donors.map((d, idx) => (
                <div
                  key={`${d.name}-${d.createdAt}-${idx}`}
                  className="list-item"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: 'var(--surface-soft)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div
                      aria-hidden="true"
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 12,
                        background: 'linear-gradient(135deg, rgba(99,102,241,0.22), rgba(56,189,248,0.18))',
                        border: '1px solid rgba(99,102,241,0.22)',
                        display: 'grid',
                        placeItems: 'center',
                        color: 'var(--accent)',
                        fontWeight: 800,
                      }}
                    >
                      {String(d.name || '?').trim().slice(0, 1).toUpperCase()}
                    </div>
                    <strong style={{ minWidth: 0, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {d.name}
                    </strong>
                  </div>
                  <span className="pill" style={{ whiteSpace: 'nowrap' }}>
                    {new Date(d.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card dash2-spotlight">
          <div className="dash2-spotlight-head">
            <h2 style={{ margin: 0 }}>Alumni Spotlight</h2>
            <span className="pill">Stories</span>
          </div>
          <SuccessStoriesCarousel />
        </div>
      </div>
    </div>
  );
}
