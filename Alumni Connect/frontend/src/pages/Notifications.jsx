import { useEffect, useState } from 'react';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);

  const loadNotifications = () => {
    fetch('http://localhost:5000/api/notifications', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then((res) => res.json())
      .then((data) => setNotifications(data.notifications || []))
      .catch(console.error);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markAsRead = (id) => {
    // Since backend doesn't have update, just remove from local state
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>Notifications</h1>
        <p className="muted">Stay updated with community posts, success stories, and events.</p>
      </div>
      <div className="card">
        {notifications.length === 0 ? (
          <p>No notifications yet.</p>
        ) : (
          <div className="list-stack">
          {notifications.map((item) => (
            <div key={item.id} className="list-item" style={{ position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h3>{item.title}</h3>
                  <p className="muted">{new Date(item.createdAt).toLocaleString()}</p>
                  <p>{item.message}</p>
                </div>
                <button className="button-outline" onClick={() => markAsRead(item.id)} style={{ fontSize: 12, padding: '4px 8px' }}>
                  Mark Read
                </button>
              </div>
            </div>
          ))}
          </div>
        )}
      </div>
    </div>
  );
}
