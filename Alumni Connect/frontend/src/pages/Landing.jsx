import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import ImageCarousel from '../components/ImageCarousel';

export default function Landing() {
  const [donors, setDonors] = useState([
    { name: 'Abhay', createdAt: new Date(Date.now() - 86400000).toISOString(), amount: '$500' },
    { name: 'Harshi', createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), amount: '$250' },
    { name: 'Vivansh', createdAt: new Date(Date.now() - 86400000 * 3).toISOString(), amount: '$100' }
  ]);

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
    <div className="landing2-root">
      
      {/* Background Graphic / Grid Overlay */}
      <div className="landing2-bg" />
      <div className="landing2-grid" />

      {/* Hero Section Container */}
      <div className="page-container landing2-hero">
        
        <div className="landing2-hero-grid">
          
          {/* Left Column: Text & CTA */}
          <div className="landing2-copy">
            
            
            <h1 className="landing2-title">Alumni Connect</h1>
            <p className="landing2-kicker">
              <span style={{ color: 'var(--accent)' }}></span>Building Networks. Fostering Growth.
            </p>
            
            
            <p className="landing2-subtitle">
              A platform for mentorship, events, and community updates — built to strengthen student–alumni connections and celebrate outcomes.
            </p>

            <div className="landing2-cta">
              <Link to="/register" className="button">Get started</Link>
              <Link to="/login" className="button-outline" style={{ color: '#dbeafe', borderColor: 'rgba(219,234,254,0.35)' }}>
                Sign in
              </Link>

            </div>
          </div>

          {/* Right Column: Hero Graphic */}
          <div className="landing2-visual">
            <div className="landing2-visual-glow" aria-hidden="true" />
            <ImageCarousel className="landing2-visual-img" />
          </div>

        </div>
      </div>

      {/* Floating Cards Bottom section */}
      <div className="page-container landing2-bottom">
        <div className="landing2-cards">
          
          <Link to="/mentorship" style={{ textDecoration: 'none' }}>
            <div className="landing2-card" style={{ background: 'var(--gradient-1)' }}>
              <h3>Mentorship<br/>Programs</h3>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', right: 20, top: 20, zIndex: 1 }}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
            </div>
          </Link>

          <Link to="/events" style={{ textDecoration: 'none' }}>
            <div className="landing2-card" style={{ background: 'var(--gradient-2)' }}>
              <h3>Exclusive<br/>Events</h3>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', right: 20, top: 20, zIndex: 1 }}><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            </div>
          </Link>

          <Link to="/community" style={{ textDecoration: 'none' }}>
            <div className="landing2-card" style={{ background: 'var(--gradient-3)' }}>
              <h3>Community<br/>Hub</h3>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', right: 20, top: 20, zIndex: 1 }}><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
            </div>
          </Link>

        </div>
      </div>

      <div className="page-container landing2-section">
        <div className="landing2-section-head">
          <h2 style={{ margin: 0, color: '#fff' }}>Everything you need in one place</h2>
          <p className="muted" style={{ margin: '10px 0 0', color: '#cbd5e1' }}>
            
          </p>
        </div>

        <div className="landing2-features">
          <div className="landing2-feature">
            <h3>Mentorship matchmaking</h3>
            <p className="muted">Request mentorship, track approvals, and keep conversations in one place.</p>
          </div>
          <div className="landing2-feature">
            <h3>Events that scale</h3>
            <p className="muted">Individual + team registrations, participant lists, winners, and galleries.</p>
          </div>
          <div className="landing2-feature">
            <h3>Community updates</h3>
            <p className="muted">Share outcomes, photos, and announcements with the entire network.</p>
          </div>
        </div>
        
      </div>

      <div className="page-container" style={{ paddingBottom: 60 }}>
        <div
          className="card"
          style={{
            background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.65), rgba(15, 23, 42, 0.35))',
            border: '1px solid rgba(148,163,184,0.18)',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <h2 style={{ margin: 0, color: '#fff' }}>Donors</h2>
          </div>
          <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 16 }}>
            {donors.length === 0 ? (
              <p className="muted" style={{ margin: 0, color: '#cbd5e1' }}>No recent donations yet.</p>
            ) : (
              donors.map((d, idx) => (
                <div
                  key={`${d.name}-${d.createdAt}-${idx}`}
                  className="donor-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 14,
                    padding: '16px 20px',
                    borderRadius: 20,
                    background: 'linear-gradient(145deg, rgba(30, 41, 59, 0.6), rgba(15, 23, 42, 0.8))',
                    border: '1px solid rgba(148,163,184,0.15)',
                    boxShadow: '0 8px 24px -8px rgba(0,0,0,0.25)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    cursor: 'pointer',
                    flex: '1 1 min-content',
                    minWidth: '220px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-4px) scale(1.01)';
                    e.currentTarget.style.boxShadow = '0 12px 28px -8px rgba(0,0,0,0.4)';
                    e.currentTarget.style.border = '1px solid rgba(148,163,184,0.3)';
                    e.currentTarget.style.background = 'linear-gradient(145deg, rgba(30, 41, 59, 0.8), rgba(15, 23, 42, 0.95))';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'none';
                    e.currentTarget.style.boxShadow = '0 8px 24px -8px rgba(0,0,0,0.25)';
                    e.currentTarget.style.border = '1px solid rgba(148,163,184,0.15)';
                    e.currentTarget.style.background = 'linear-gradient(145deg, rgba(30, 41, 59, 0.6), rgba(15, 23, 42, 0.8))';
                  }}
                >
                  <div
                    aria-hidden="true"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #6366f1, #38bdf8)',
                      display: 'grid',
                      placeItems: 'center',
                      color: '#fff',
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      boxShadow: '0 0 16px rgba(56,189,248,0.3)',
                    }}
                  >
                    {String(d.name || '?').trim().slice(0, 1).toUpperCase()}
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <strong style={{ color: '#fff', fontSize: '1.1rem', display: 'block', marginBottom: 2, letterSpacing: '-0.01em' }}>
                      {d.name}
                    </strong>
                    <div style={{ color: '#94a3b8', fontSize: '0.85rem', fontWeight: 500 }}>
                      {new Date(d.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      
    </div>
  );
}
