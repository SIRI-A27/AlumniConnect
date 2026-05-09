export default function EventCard({ event, onJoin, userRole, onViewDetails }) {
  const isAdmin = userRole === 'admin';
  const canJoin = userRole === 'student' || userRole === 'alumni';

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>{event.title}</h3>
        <span style={{ color: '#7dd3fc' }}>{event.date}</span>
      </div>
      <p className="muted">{event.location}</p>
      <p style={{ marginTop: 16 }}>{event.description}</p>
      {isAdmin && (
        <button className="button" type="button" style={{ marginTop: 18 }} onClick={() => onViewDetails?.(event)}>
          View Details
        </button>
      )}
      {canJoin && (
        <button className="button" type="button" style={{ marginTop: 18 }} onClick={() => onJoin?.(event)}>
          Join Event
        </button>
      )}
    </div>
  );
}
