import { useEffect, useState } from 'react';
import { seededEvents, getIndividualCount, getParticipantCount, getTeamCount } from '../data/eventSeed';

function getAdminEventIndividualCount(event) {
  if (!event) return 0;
  return event.registrations?.filter((r) => r.mode === 'Individual').length || event.attendees?.length || 0;
}

function getAdminEventTeamCount(event) {
  if (!event) return 0;
  return event.teams?.length || event.registrations?.filter((r) => r.mode === 'Team').length || 0;
}

function getAdminEventParticipantCount(event) {
  if (!event) return 0;
  return (
    (event.registrations?.filter((r) => r.mode === 'Individual').length || event.attendees?.length || 0) +
    (event.teams?.reduce((sum, team) => sum + (team.members?.length || 0), 0) || 0)
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [mentorships, setMentorships] = useState([]);
  const [donations, setDonations] = useState([]);
  const [adminEvents, setAdminEvents] = useState(seededEvents);
  const [selectedAdminEventId, setSelectedAdminEventId] = useState(seededEvents[0]?.id || null);
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventMessage, setEventMessage] = useState('');
  const [editForm, setEditForm] = useState({ status: 'Upcoming', winners: { first: '', second: '', third: '' }, summary: '', images: [] });
  const [activeTab, setActiveTab] = useState('stats');
  const [message, setMessage] = useState('');

  const [participantsModalEvent, setParticipantsModalEvent] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [participantsTotal, setParticipantsTotal] = useState(0);
  const [participantsPage, setParticipantsPage] = useState(1);
  const [participantsQuery, setParticipantsQuery] = useState('');
  const [participantsMode, setParticipantsMode] = useState('');
  const [participantsLoading, setParticipantsLoading] = useState(false);

  const [responseRows, setResponseRows] = useState([]);
  const [responsesTotal, setResponsesTotal] = useState(0);
  const [responsesQuery, setResponsesQuery] = useState('');
  const [responsesStatus, setResponsesStatus] = useState('');
  const [responsesLoading, setResponsesLoading] = useState(false);

  const token = localStorage.getItem('alumni_connect_token');

  useEffect(() => {
    fetchStats();
    fetchAdminEvents();

    const intervalId = setInterval(() => {
      fetchStats();
      fetchAdminEvents();
    }, 7000);

    return () => clearInterval(intervalId);
  }, []);

  const fetchAdminEvents = () => {
    fetch('http://localhost:5000/api/events', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then((res) => res.json())
      .then((data) => {
        const activeEvents = Array.isArray(data.events) ? data.events : [];
        const validEvents = activeEvents.length > 0 ? activeEvents : seededEvents;
        setAdminEvents(validEvents);
        setSelectedAdminEventId(validEvents[0]?.id || selectedAdminEventId);
        setStats((prevStats) => {
          if (!prevStats) return prevStats;
          return {
            ...prevStats,
            totalEvents: validEvents.length,
            eventParticipation: validEvents.reduce((count, event) => count + getAdminEventParticipantCount(event), 0),
          };
        });
      })
      .catch(() => {
        setAdminEvents(seededEvents);
        setStats((prevStats) => {
          if (!prevStats) return prevStats;
          return {
            ...prevStats,
            totalEvents: seededEvents.length,
            eventParticipation: seededEvents.reduce((count, event) => count + getAdminEventParticipantCount(event), 0),
          };
        });
      });
  };

  const fetchStats = () => {
    fetch('http://localhost:5000/api/admin/stats', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Failed to load admin stats');
        return data;
      })
      .then((data) => {
        const validEvents = adminEvents.length > 0 ? adminEvents : seededEvents;
        setStats({
          ...data,
          totalEvents: validEvents.length,
          eventParticipation: validEvents.reduce((count, event) => count + getAdminEventParticipantCount(event), 0),
        });
      })
      .catch((err) => {
        console.error(err);
        // Prevent infinite "Loading..." if stats API fails.
        const validEvents = adminEvents.length > 0 ? adminEvents : seededEvents;
        setStats((prev) => prev || {
          totalUsers: 0,
          students: 0,
          alumni: 0,
          teachers: 0,
          admins: 0,
          totalDonations: 0,
          mentorshipPending: 0,
          mentorshipAccepted: 0,
          mentorshipRejected: 0,
          activeConnections: 0,
          chatActivity: 0,
          totalEvents: validEvents.length,
          eventParticipation: validEvents.reduce((count, event) => count + getAdminEventParticipantCount(event), 0),
        });
        setMessage('Unable to load admin stats from server. Showing cached/fallback data.');
      });
  };

  const fetchUsers = () => {
    fetch('http://localhost:5000/api/admin/users', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Failed to load users');
        return data;
      })
      .then((data) => setUsers(Array.isArray(data.users) ? data.users : []))
      .catch((e) => {
        console.error(e);
        setUsers([]);
        setMessage(e.message);
      });
  };

  const fetchMentorships = () => {
    fetch('http://localhost:5000/api/admin/mentorships', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'Failed to load mentorships');
        return data;
      })
      .then((data) => setMentorships(Array.isArray(data.mentorships) ? data.mentorships : []))
      .catch((e) => {
        console.error(e);
        setMentorships([]);
        setMessage(e.message);
      });
  };

  const fetchDonations = () => {
    fetch('http://localhost:5000/api/donations', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then((res) => res.json())
      .then((data) => setDonations(data.history || []))
      .catch(console.error);
  };

  const selectedAdminEvent = adminEvents.find((event) => event.id === selectedAdminEventId);

  if (!stats) return <div className="page-container"><div className="card"><p>Loading admin analytics...</p></div></div>;

  const openParticipants = async (event) => {
    setParticipantsModalEvent(event);
    setParticipantsPage(1);
    setParticipantsQuery('');
    setParticipantsMode('');
    setResponsesQuery('');
    setResponsesStatus('');
    setResponseRows([]);
    setResponsesTotal(0);
    await loadResponses(event.id, { q: '', status: '' });
  };

  const loadResponses = async (eventId, { q, status }) => {
    setResponsesLoading(true);
    setEventMessage('');
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (status) params.set('status', status);
      const res = await fetch(`http://localhost:5000/api/events/${eventId}/responses?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load responses');
      setResponseRows(Array.isArray(data.responses) ? data.responses : []);
      setResponsesTotal(data.total || 0);
    } catch (e) {
      setEventMessage(e.message);
      setResponseRows([]);
      setResponsesTotal(0);
    } finally {
      setResponsesLoading(false);
    }
  };

  const loadParticipants = async (eventId, { page, q, mode }) => {
    setParticipantsLoading(true);
    setEventMessage('');
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('pageSize', '10');
      if (q) params.set('q', q);
      if (mode) params.set('mode', mode);
      const res = await fetch(`http://localhost:5000/api/events/${eventId}/participants?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load participants');
      setParticipants(Array.isArray(data.participants) ? data.participants : []);
      setParticipantsTotal(data.total || 0);
      setParticipantsPage(data.page || page);
    } catch (e) {
      setEventMessage(e.message);
      setParticipants([]);
      setParticipantsTotal(0);
    } finally {
      setParticipantsLoading(false);
    }
  };

  const onEditImages = (files) => {
    const list = Array.from(files || []);
    if (!list.length) return;
    Promise.all(
      list.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(file);
          })
      )
    ).then((encoded) => {
      setEditForm((prev) => ({ ...prev, images: encoded }));
    });
  };

  const saveEventUpdates = async () => {
    if (!editingEventId) return;
    setEventMessage('');
    try {
      const res = await fetch(`http://localhost:5000/api/events/${editingEventId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: editForm.title,
          description: editForm.description,
          date: editForm.date,
          location: editForm.location,
          galleryImages: editForm.images,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update event');
      setEventMessage('Event updated successfully.');
      setEditingEventId(null);
      fetchAdminEvents();
    } catch (e) {
      setEventMessage(e.message);
    }
  };

  const postEventUpdate = async () => {
    if (!editingEventId) return;
    setEventMessage('');
    try {
      const res = await fetch(`http://localhost:5000/api/events/${editingEventId}/post-update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          winners: editForm.winners,
          summary: editForm.summary,
          images: editForm.images,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to post update');
      setEventMessage('Posted to Community successfully.');
      setEditingEventId(null);
      fetchAdminEvents();
    } catch (e) {
      setEventMessage(e.message);
    }
  };

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>Admin Dashboard</h1>
        <p className="muted">Manage users, events, and view analytics.</p>
        <div className="tabs-row">
          <button
            className={activeTab === 'stats' ? 'button' : 'button-outline'}
            onClick={() => {
              setActiveTab('stats');
              fetchStats();
            }}
          >Analytics</button>
          <button className={(activeTab === 'users' || activeTab === 'students') ? 'button' : 'button-outline'} onClick={() => { setActiveTab('users'); fetchUsers(); }}>Users</button>
          <button className={activeTab === 'mentorships' ? 'button' : 'button-outline'} onClick={() => { setActiveTab('mentorships'); fetchMentorships(); }}>Mentorships</button>
          <button
            className={activeTab === 'events' ? 'button' : 'button-outline'}
            onClick={() => {
              setActiveTab('events');
              fetchAdminEvents();
            }}
          >Events</button>
          <button
            className={activeTab === 'donations' ? 'button' : 'button-outline'}
            onClick={() => {
              setActiveTab('donations');
              fetchDonations();
            }}
          >Donations</button>
        </div>
      </div>

      {message && <p className="message-info" style={{ marginBottom: 16 }}>{message}</p>}

      {activeTab === 'stats' && (
        <>
          <div className="grid grid-3">
            <div className="card">
              <h3>Total Users</h3>
              <p className="stat-value">{stats.totalUsers}</p>
            </div>
            <div className="card">
              <h3>Students</h3>
              <p className="stat-value">{stats.students}</p>
            </div>
            <div className="card">
              <h3>Alumni</h3>
              <p className="stat-value">{stats.alumni}</p>
            </div>
            <div className="card">
              <h3>Teachers</h3>
              <p className="stat-value">{stats.teachers}</p>
            </div>
            <div className="card">
              <h3>Total Donations</h3>
              <p className="stat-value">{stats.totalDonations}</p>
            </div>
            <div className="card">
              <h3>Active Mentor Pairs</h3>
              <p className="stat-value">{stats.activeConnections}</p>
            </div>
          </div>
          <div className="grid grid-3" style={{ marginTop: 20 }}>
            <div className="card">
              <h3>Events Created</h3>
              <p className="stat-value">{stats.totalEvents}</p>
            </div>
            <div className="card">
              <h3>Event Participation</h3>
              <p className="stat-value">{stats.eventParticipation}</p>
            </div>
            <div className="card">
              <h3>Chat Messages</h3>
              <p className="stat-value">{stats.chatActivity}</p>
            </div>
          </div>
        </>
      )}

      {activeTab === 'users' && (
        <div className="card">
          <h2>Users</h2>
          <div style={{ marginBottom: 16 }}>
            <button className="button-outline" onClick={() => setActiveTab('users')}>All Users</button>
            <button className="button" onClick={() => setActiveTab('students')} style={{ marginLeft: 8 }}>View Students</button>
          </div>
          <div className="list-stack">
          {users.map((user) => (
            <div key={user.id} className="list-item">
              <p><strong>{user.name}</strong> ({user.role})</p>
              <p>Email: {user.email}</p>
            </div>
          ))}
          </div>
        </div>
      )}

      {activeTab === 'students' && (
        <div className="card">
          <h2>Students</h2>
          <div style={{ marginBottom: 16 }}>
            <button className="button-outline" onClick={() => setActiveTab('users')}>All Users</button>
            <button className="button" onClick={() => setActiveTab('students')} style={{ marginLeft: 8 }}>View Students</button>
          </div>
          <div className="list-stack">
          {users.filter(user => user.role === 'student').map((student) => (
            <div key={student.id} className="list-item">
              <p><strong>{student.name}</strong></p>
              <p><strong>Roll No:</strong> {student.rollNo || 'N/A'}</p>
              <p><strong>Department:</strong> {student.branch || 'N/A'}</p>
              <p><strong>Email:</strong> {student.email}</p>
            </div>
          ))}
          </div>
        </div>
      )}

      {activeTab === 'mentorships' && (
        <div className="card">
          <h2>Mentorship Pairs</h2>
          <div className="list-stack">
          {mentorships.map((item) => (
            <div key={item.id} className="list-item">
              <p><strong>Mentor:</strong> {item.mentorName} | <strong>Student:</strong> {item.studentName}</p>
              <p>Status: {item.status}</p>
              <p>Message: {item.message}</p>
            </div>
          ))}
          </div>
        </div>
      )}

      {activeTab === 'events' && (
        <div className="card">
          <h2>Event Management</h2>
          <div className="list-stack">
            {adminEvents.map((event) => (
              <div key={event.id} className="list-item">
                <p><strong>{event.title}</strong></p>
                <p className="muted">Date: {event.date || event.startDate || '—'} | Location: {event.location || event.venue || '—'}</p>
                <div style={{ marginTop: 8 }}>
                  <button className="button-outline" type="button" onClick={() => openParticipants(event)}>View List</button>
                  <button className="button-outline" type="button" onClick={() => {
                    setEditingEventId(event.id);
                    setEventMessage('');
                    setEditForm({
                      title: event.title || '',
                      description: event.description || event.detailedDescription || event.shortDescription || '',
                      date: event.date || event.startDate || '',
                      location: event.location || event.venue || '',
                      images: Array.isArray(event.galleryImages) ? event.galleryImages : [],
                    });
                  }} style={{ marginLeft: 8 }}>
                    Edit Event
                  </button>
                </div>
              </div>
            ))}
          </div>

          {editingEventId && (
            <div className="card" style={{ marginTop: 16 }}>
              <h3>Edit Event</h3>
              <div className="form-grid">
                <label>Title<input value={editForm.title} onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))} /></label>
                <label>Date<input type="date" value={editForm.date} onChange={(e) => setEditForm((p) => ({ ...p, date: e.target.value }))} /></label>
                <label style={{ gridColumn: '1 / -1' }}>Location<input value={editForm.location} onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))} /></label>
                <label style={{ gridColumn: '1 / -1' }}>Description<textarea rows="4" value={editForm.description} onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))} /></label>
              </div>

              <label>Upload Event Images<input type="file" accept="image/*" multiple onChange={(e) => onEditImages(e.target.files)} /></label>
              {editForm.images?.length > 0 && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                  {editForm.images.slice(0, 8).map((img, idx) => (
                    <img key={idx} src={img} alt={`preview-${idx}`} style={{ width: 120, height: 84, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border)' }} />
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
                <button className="button" type="button" onClick={saveEventUpdates}>Save Updates</button>
                <button className="button-outline" type="button" onClick={() => setEditingEventId(null)}>Cancel</button>
              </div>
              {eventMessage && <p className="message-info" style={{ marginTop: 10 }}>{eventMessage}</p>}
            </div>
          )}
        </div>
      )}

      {activeTab === 'donations' && (
        <div className="card">
          <h2>Donation Records</h2>
          <p className="muted" style={{ marginTop: 8, marginBottom: 18 }}>
            View all donations collected through the alumni donations page.
          </p>
          {donations.length === 0 ? (
            <p>No donations found yet.</p>
          ) : (
            <div className="list-stack">
              {donations.map((donation) => (
                <div key={donation.id} className="list-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
                    <div>
                      <strong>{donation.name || `User ${donation.userId}`}</strong>
                      <p className="muted" style={{ margin: '6px 0 0' }}>{donation.purpose}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ margin: 0, fontWeight: 700 }}>₹{donation.amount}</p>
                      <p className="muted" style={{ margin: '6px 0 0' }}>{new Date(donation.date).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <p className="muted" style={{ marginTop: 10, fontSize: '0.9rem' }}>Payment ID: {donation.paymentId || 'N/A'} • Order ID: {donation.orderId || 'N/A'}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {participantsModalEvent && (
        <div className="overlay-panel" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(8px)', zIndex: 1100, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <div className="card" style={{ width: 'min(1100px, 100%)', maxHeight: '92vh', overflow: 'hidden', padding: 0, borderRadius: 24, position: 'relative', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)' }}>
            <div style={{ padding: 22, borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0 }}>Alumni Responses</h3>
                <p className="muted" style={{ margin: '6px 0 0' }}>{participantsModalEvent.title}</p>
              </div>
              <button className="button-outline" type="button" onClick={() => setParticipantsModalEvent(null)}>Close</button>
            </div>

            <div style={{ padding: 22, display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  value={responsesQuery}
                  onChange={(e) => setResponsesQuery(e.target.value)}
                  placeholder="Search name, email, branch..."
                  style={{ maxWidth: 420 }}
                />
                <select value={responsesStatus} onChange={(e) => setResponsesStatus(e.target.value)} style={{ width: 180 }}>
                  <option value="">All</option>
                  <option value="attending">Attending</option>
                  <option value="not attending">Not attending</option>
                </select>
                <button
                  className="button-outline"
                  type="button"
                  onClick={() => loadResponses(participantsModalEvent.id, { q: responsesQuery.trim(), status: responsesStatus })}
                >
                  Apply
                </button>
                <span className="muted" style={{ marginLeft: 'auto' }}>{responsesTotal} records</span>
              </div>

              <div style={{ overflow: 'auto', border: '1px solid var(--border)', borderRadius: 16 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 900 }}>
                  <thead>
                    <tr style={{ background: 'var(--surface-soft)' }}>
                      <th style={{ textAlign: 'left', padding: 12, borderBottom: '1px solid var(--border)' }}>Name</th>
                      <th style={{ textAlign: 'left', padding: 12, borderBottom: '1px solid var(--border)' }}>Email</th>
                      <th style={{ textAlign: 'left', padding: 12, borderBottom: '1px solid var(--border)' }}>Branch</th>
                      <th style={{ textAlign: 'left', padding: 12, borderBottom: '1px solid var(--border)' }}>Year</th>
                      <th style={{ textAlign: 'left', padding: 12, borderBottom: '1px solid var(--border)' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {responsesLoading ? (
                      <tr><td colSpan="5" style={{ padding: 16 }}>Loading...</td></tr>
                    ) : responseRows.length === 0 ? (
                      <tr><td colSpan="5" style={{ padding: 16 }}>No responses found.</td></tr>
                    ) : (
                      responseRows.map((r) => (
                        <tr key={r.userId}>
                          <td style={{ padding: 12, borderBottom: '1px solid var(--border)' }}><strong>{r.name}</strong></td>
                          <td style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>{r.email || '-'}</td>
                          <td style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>{r.branch || '-'}</td>
                          <td style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>{r.passingYear || '-'}</td>
                          <td style={{ padding: 12, borderBottom: '1px solid var(--border)' }}>
                            <span className="pill" style={{ background: r.status === 'attending' ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)', borderColor: r.status === 'attending' ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)' }}>
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {eventMessage && <p className="message-info" style={{ marginTop: 0 }}>{eventMessage}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
