import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { seededEvents } from '../data/eventSeed';

const emptyIndividualReg = { rollNo: '', name: '', department: '', email: '', phone: '', college: '', notes: '' };
const emptyTeamCreate = { teamName: '', members: '', notes: '' };
const emptyTeamJoin = { teamCode: '' };



function buildTeammates(membersRaw) {
  return membersRaw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const parts = line.split(',').map((p) => p.trim()).filter(Boolean);
      const name = parts[0] || line;
      const email = parts[1] || `${name.replace(/\s+/g, '.').toLowerCase()}@team.local`;
      const phone = parts[2] || '';
      const branch = parts[3] || '';
      const college = parts[4] || '';
      return { userId: -1 * (index + 1), name, email, phone, branch, college };
    });
}

export default function EventDetails() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const role = localStorage.getItem('alumni_connect_user_role');
  const userId = parseInt(localStorage.getItem('alumni_connect_user_id') || '0', 10);
  const userName = localStorage.getItem('alumni_connect_user') || 'Student';

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isServerEvent, setIsServerEvent] = useState(false);
  const [regFlow, setRegFlow] = useState('individual');
  const [teamMode, setTeamMode] = useState('create');
  const [individualReg, setIndividualReg] = useState({ ...emptyIndividualReg, name: userName });
  const [teamCreate, setTeamCreate] = useState(emptyTeamCreate);
  const [teamJoin, setTeamJoin] = useState(emptyTeamJoin);
  const [regMessage, setRegMessage] = useState('');
  const [rsvpMessage, setRsvpMessage] = useState('');

  useEffect(() => {
    const id = parseInt(eventId, 10);
    fetch('http://localhost:5000/api/events')
      .then((res) => res.json())
      .then((data) => {
        const allEvents = Array.isArray(data.events) ? data.events : [];
        const fromServer = allEvents.find((item) => item.id === id);
        const matched = fromServer || seededEvents.find((item) => item.id === id);
        setEvent(matched || null);
        setIsServerEvent(Boolean(fromServer));
        setLoading(false);
      })
      .catch(() => {
        const matched = seededEvents.find((item) => item.id === parseInt(eventId, 10));
        setEvent(matched || null);
        setIsServerEvent(false);
        setLoading(false);
      });
  }, [eventId]);

  const eventTitle = String(event?.title || '').trim();
  const eventDescription = String(event?.description || event?.detailedDescription || event?.shortDescription || '').trim();
  const eventDate = event?.date || event?.startDate || '';
  const eventLocation = String(event?.location || event?.venue || '').trim();
  const createdBy = event?.createdBy;

  const getResponseList = (eventObj) => {
    if (!eventObj) return [];
    if (Array.isArray(eventObj.responses)) return eventObj.responses;
    if (Array.isArray(eventObj.rsvp)) return eventObj.rsvp.map((r) => ({ userId: r.userId, status: r.status }));
    return [];
  };

  const getResponseStats = (eventObj) => {
    const list = getResponseList(eventObj);
    const normalized = list
      .map((r) => ({
        userId: r.userId,
        status: String(r.status || '').toLowerCase(),
      }))
      .filter((r) => r.userId && (r.status === 'attending' || r.status === 'attend' || r.status === 'not attending' || r.status === 'not attend'));

    const attending = normalized.filter((r) => r.status === 'attending' || r.status === 'attend').length;
    const notAttending = normalized.filter((r) => r.status === 'not attending' || r.status === 'not attend').length;
    return { total: attending + notAttending, attending, notAttending };
  };

  const getMyRsvp = (eventObj) => {
    if (!eventObj) return '';
    const list = Array.isArray(eventObj.responses) ? eventObj.responses : (Array.isArray(eventObj.rsvp) ? eventObj.rsvp : []);
    const row = list.find((r) => r.userId === userId);
    if (!row) return '';
    const status = String(row.status || '').toLowerCase();
    if (status === 'attending' || status === 'attend') return 'attending';
    if (status === 'not attending' || status === 'not attend') return 'not attending';
    return '';
  };

  const respondToEvent = async (status) => {
    if (!event) return;
    if (!isServerEvent) {
      setRsvpMessage('This event is not available on the server yet. Please refresh Events so it loads from the backend.');
      return;
    }
    setRsvpMessage('');
    try {
      const token = localStorage.getItem('alumni_connect_token');
      const response = await fetch(`http://localhost:5000/api/events/${event.id}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to save response');
      setEvent(data.event);
      setRsvpMessage('Response updated.');
    } catch (err) {
      setRsvpMessage(err.message);
    }
  };

  const alreadyRegistered = (eventObj) => eventObj.registrations?.some((reg) => reg.userId === userId);
  const alreadyInTeam = (eventObj) => eventObj.teams?.some((team) =>
    team.members.some((member) => member.userId === userId) ||
    team.joinedMembers?.some((member) => member.userId === userId)
  ) || false;
  const individualCount = (eventObj) => eventObj.registrations?.filter((reg) => reg.mode === 'Individual').length || 0;
  const teamCount = (eventObj) => eventObj.teams?.length || 0;
  const teamMemberCount = (eventObj) => eventObj.teams?.reduce((sum, team) => sum + (team.members?.length || 0), 0) || 0;

  const registerIndividual = async (e) => {
    e.preventDefault();
    if (!event) return;
    if (!individualReg.rollNo || !individualReg.name || !individualReg.department || !individualReg.email || !individualReg.phone) {
      setRegMessage('Please fill all required fields.');
      return;
    }
    if (alreadyRegistered(event) || alreadyInTeam(event)) {
      setRegMessage('You are already registered for this event.');
      return;
    }
    
    try {
      const response = await fetch(`http://localhost:5000/api/events/${event.id}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('alumni_connect_token')}`
        },
        body: JSON.stringify({
          action: 'individual',
          rollNo: individualReg.rollNo,
          name: individualReg.name,
          email: individualReg.email,
          phone: individualReg.phone,
          branch: individualReg.department,
          college: individualReg.college,
          notes: individualReg.notes,
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Registration failed');
      
      setEvent(data.event);
      setRegMessage('Individual registration confirmed.');
      setIndividualReg({ ...emptyIndividualReg, name: userName });
    } catch (err) {
      setRegMessage(err.message);
    }
  };

  const createTeam = async (e) => {
    e.preventDefault();
    if (!event) return;
    if (!teamCreate.teamName || !teamCreate.members.trim()) {
      setRegMessage('Provide team name and teammates. Format: Name, Email, Phone, Branch, College (one per line).');
      return;
    }
    if (alreadyRegistered(event) || alreadyInTeam(event)) {
      setRegMessage('You are already part of this event.');
      return;
    }

    const token = localStorage.getItem('alumni_connect_token');
    const teammates = buildTeammates(teamCreate.members);
    const leader = {
      userId,
      name: individualReg.name || userName,
      email: individualReg.email,
      phone: individualReg.phone,
      branch: individualReg.department,
      college: individualReg.college,
      rollNo: individualReg.rollNo,
    };
    const members = [leader, ...teammates].filter((m) => m.name && m.email);

    try {
      const response = await fetch(`http://localhost:5000/api/events/${event.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          action: 'team_create',
          teamName: teamCreate.teamName,
          notes: teamCreate.notes,
          members,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Team registration failed');
      setEvent(data.event);
      setRegMessage(`Team created. Team Code: ${data.team?.teamCode || ''}`.trim());
      setTeamCreate(emptyTeamCreate);
    } catch (err) {
      setRegMessage(err.message);
    }
  };

  const requestJoinTeam = async (e) => {
    e.preventDefault();
    if (!event) return;
    const code = teamJoin.teamCode.trim().toUpperCase();
    if (!code) {
      setRegMessage('Please enter a team code.');
      return;
    }
    if (alreadyRegistered(event) || alreadyInTeam(event)) {
      setRegMessage('You are already part of this event.');
      return;
    }

    try {
      const token = localStorage.getItem('alumni_connect_token');
      const response = await fetch(`http://localhost:5000/api/events/${event.id}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          action: 'team_join',
          teamCode: code,
          member: {
            name: individualReg.name || userName,
            email: individualReg.email,
            phone: individualReg.phone,
            branch: individualReg.department,
            college: individualReg.college,
            rollNo: individualReg.rollNo,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Join team failed');
      setEvent(data.event);
      setRegMessage('Successfully joined the team.');
      setTeamJoin(emptyTeamJoin);
    } catch (err) {
      setRegMessage(err.message);
    }
  };

  if (loading) {
    return <div className="page-container"><div className="card"><p>Loading event details...</p></div></div>;
  }

  if (!event) {
    return (
      <div className="page-container">
        <div className="card">
          <h1>Event Not Found</h1>
          <p className="muted">The event you are looking for does not exist or has been removed.</p>
          <button className="button" type="button" onClick={() => navigate('/events')} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="card hero-section" style={{ marginBottom: 24, paddingTop: 64 }}>
        <button className="button-outline" type="button" onClick={() => navigate('/events')} style={{ position: 'absolute', top: 24, left: 24, display: 'inline-flex', alignItems: 'center', gap: 8, border: 'none', background: 'transparent', padding: 0, color: 'var(--muted)' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          Back
        </button>
        <h1 style={{ marginTop: 0 }}>{eventTitle || 'Event'}</h1>
        <p className="muted">
          {eventDate ? `Date: ${eventDate}` : 'Date: TBD'}
          {eventLocation ? ` • Location: ${eventLocation}` : ''}
        </p>
      </div>

      <div className="card" style={{ marginBottom: 24, padding: 32 }}>
        {event.eventPoster && <img src={event.eventPoster} alt={event.title} style={{ width: '100%', height: 360, objectFit: 'cover', borderRadius: 16, marginBottom: 32 }} />}
        
        <div className="grid grid-2" style={{ marginBottom: 16 }}>
          <div className="card" style={{ padding: 24, boxShadow: 'none', background: 'var(--surface-soft)' }}>
            <h3 style={{ margin: '0 0 10px' }}>Event</h3>
            <p className="muted" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
              {eventDescription || 'No description provided.'}
            </p>
          </div>

          <div className="card" style={{ padding: 24, boxShadow: 'none', background: 'var(--surface-soft)' }}>
            <h3 style={{ margin: '0 0 10px' }}>Details</h3>
            <div className="list-stack">
              <div className="list-item">
                <p className="muted" style={{ margin: 0 }}>Title</p>
                <p style={{ margin: '6px 0 0', fontWeight: 700 }}>{eventTitle || '—'}</p>
              </div>
              <div className="list-item">
                <p className="muted" style={{ margin: 0 }}>Date</p>
                <p style={{ margin: '6px 0 0', fontWeight: 600 }}>{eventDate || '—'}</p>
              </div>
              <div className="list-item">
                <p className="muted" style={{ margin: 0 }}>Location</p>
                <p style={{ margin: '6px 0 0', fontWeight: 600 }}>{eventLocation || '—'}</p>
              </div>
              <div className="list-item">
                <p className="muted" style={{ margin: 0 }}>Created By (Admin)</p>
                <p style={{ margin: '6px 0 0', fontWeight: 600 }}>
                  {createdBy ? `Admin #${createdBy}` : '—'}
                </p>
              </div>
              {role === 'admin' && (
                <div className="list-item">
                  <p className="muted" style={{ margin: 0 }}>Responses</p>
                  <p style={{ margin: '6px 0 0', fontWeight: 600 }}>
                    {(() => {
                      const stats = getResponseStats(event);
                      return `${stats.total} total • ${stats.attending} attending • ${stats.notAttending} not attending`;
                    })()}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {Array.isArray(event.galleryImages) && event.galleryImages.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginTop: 0 }}>Event Gallery</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
            {event.galleryImages.slice(0, 12).map((img, idx) => (
              <img key={idx} src={img} alt={`gallery-${idx}`} style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 16, border: '1px solid var(--border)' }} />
            ))}
          </div>
        </div>
      )}

      {(role === 'alumni' || role === 'teacher') && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3>Event Response</h3>
          {role === 'teacher' ? (
            <p className="muted">Teachers can view events (read-only).</p>
          ) : (
            <>
              <p className="muted" style={{ marginTop: 0 }}>
                Your status: <strong>{getMyRsvp(event) || 'No response yet'}</strong>
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  className={getMyRsvp(event) === 'attending' ? 'button' : 'button-outline'}
                  type="button"
                  onClick={() => respondToEvent('attending')}
                >
                  Attend
                </button>
                <button
                  className={getMyRsvp(event) === 'not attending' ? 'button' : 'button-outline'}
                  type="button"
                  onClick={() => respondToEvent('not attending')}
                >
                  Not Attend
                </button>
              </div>
              {rsvpMessage && <p className="message-info" style={{ marginTop: 10 }}>{rsvpMessage}</p>}
            </>
          )}
        </div>
      )}

      {role === 'student' ? (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3>Registration</h3>
          {alreadyRegistered(event) || alreadyInTeam(event) ? (
            <p className="message-info">You are already registered for this event.</p>
          ) : (
            <>
                        {(event.participationMode === 'Individual' || event.participationMode === 'Both') && (
                <button className={regFlow === 'individual' ? 'button' : 'button-outline'} type="button" onClick={() => { setRegFlow('individual'); setRegMessage(''); }}>
                  Register as Individual
                </button>
              )}
              {(event.participationMode === 'Team' || event.participationMode === 'Both') && (
                <button className={regFlow === 'team' ? 'button' : 'button-outline'} type="button" onClick={() => { setRegFlow('team'); setTeamMode('create'); setRegMessage(''); }} style={{ marginLeft: 10 }}>
                  Register as Team
                </button>
              )}

              {regFlow === 'individual' && (
                <form onSubmit={registerIndividual} className="form-grid" style={{ marginTop: 14 }}>
                  <label>Roll No*<input value={individualReg.rollNo} onChange={(e) => setIndividualReg((p) => ({ ...p, rollNo: e.target.value }))} required /></label>
                  <label>Name*<input value={individualReg.name} onChange={(e) => setIndividualReg((p) => ({ ...p, name: e.target.value }))} required /></label>
                  <label>Department*<input value={individualReg.department} onChange={(e) => setIndividualReg((p) => ({ ...p, department: e.target.value }))} required /></label>
                  <label>Email*<input type="email" value={individualReg.email} onChange={(e) => setIndividualReg((p) => ({ ...p, email: e.target.value }))} required /></label>
                  <label>Phone*<input value={individualReg.phone} onChange={(e) => setIndividualReg((p) => ({ ...p, phone: e.target.value }))} required /></label>
                  <label>College<input value={individualReg.college} onChange={(e) => setIndividualReg((p) => ({ ...p, college: e.target.value }))} placeholder="Vasavi College of Engineering" /></label>
                  <label style={{ gridColumn: '1 / -1' }}>Notes<textarea rows="2" value={individualReg.notes} onChange={(e) => setIndividualReg((p) => ({ ...p, notes: e.target.value }))} /></label>
                  <div style={{ gridColumn: '1 / -1' }}><button className="button" type="submit">Confirm Participation</button></div>
                </form>
              )}

              {regFlow === 'team' && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                    <button className={teamMode === 'create' ? 'button' : 'button-outline'} type="button" onClick={() => { setTeamMode('create'); setRegMessage(''); }}>
                      Create Team
                    </button>
                    <button className={teamMode === 'join' ? 'button' : 'button-outline'} type="button" onClick={() => { setTeamMode('join'); setRegMessage(''); }}>
                      Join Team
                    </button>
                  </div>

                  {teamMode === 'create' && (
                    <form onSubmit={createTeam} className="form-grid" style={{ marginTop: 10 }}>
                      <label>Team Name*<input value={teamCreate.teamName} onChange={(e) => setTeamCreate((p) => ({ ...p, teamName: e.target.value }))} required /></label>
                      <label style={{ gridColumn: '1 / -1' }}>
                        Add Members (one per line)*
                        <textarea
                          rows="6"
                          value={teamCreate.members}
                          onChange={(e) => setTeamCreate((p) => ({ ...p, members: e.target.value }))}
                          required
                          placeholder="Name, Email, Phone, Branch, College"
                        />
                      </label>
                      <label style={{ gridColumn: '1 / -1' }}>Notes<textarea rows="3" value={teamCreate.notes} onChange={(e) => setTeamCreate((p) => ({ ...p, notes: e.target.value }))} /></label>
                      <div style={{ gridColumn: '1 / -1' }}><button className="button" type="submit">Create Team</button></div>
                    </form>
                  )}

                  {teamMode === 'join' && (
                    <form onSubmit={requestJoinTeam} className="form-grid" style={{ marginTop: 10 }}>
                      <label>Team Code*<input value={teamJoin.teamCode} onChange={(e) => setTeamJoin((p) => ({ ...p, teamCode: e.target.value }))} required /></label>
                      <div style={{ gridColumn: '1 / -1' }}><button className="button" type="submit">Join Team</button></div>
                    </form>
                  )}
                </div>
              )}
            </>
          )}
          {regMessage && <p className="message-info" style={{ marginTop: 10 }}>{regMessage}</p>}
        </div>
      ) : null}
    </div>
  );
}
