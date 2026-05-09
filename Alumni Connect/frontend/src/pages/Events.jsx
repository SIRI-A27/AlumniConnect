import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { seededEvents, isUpcomingEvent, sortEventsByStartDate, sortEventsByEndDateDesc } from '../data/eventSeed';

const emptyEvent = {
  title: '',
  description: '',
  date: '',
  location: '',
  galleryImages: [],
};

const emptyIndividualReg = { rollNo: '', name: '', department: '', email: '', notes: '' };
const emptyTeamCreate = { teamName: '', members: '', teammates: [], notes: '' };
const emptyTeamJoin = { teamCode: '' };

function generateTeamCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function Events() {
  const role = localStorage.getItem('alumni_connect_user_role');
  const userId = parseInt(localStorage.getItem('alumni_connect_user_id') || '0', 10);
  const userName = localStorage.getItem('alumni_connect_user') || 'Student';

  const [events, setEvents] = useState(seededEvents);
  const [form, setForm] = useState(emptyEvent);
  const [selectedEventId, setSelectedEventId] = useState(seededEvents[0]?.id || null);
  const [adminMessage, setAdminMessage] = useState('');
  const [regFlow, setRegFlow] = useState('');
  const [individualReg, setIndividualReg] = useState({ ...emptyIndividualReg, name: userName });
  const [teamCreate, setTeamCreate] = useState(emptyTeamCreate);
  const [teamJoin, setTeamJoin] = useState(emptyTeamJoin);
  const [regMessage, setRegMessage] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [feedbackDraft, setFeedbackDraft] = useState('');
  const [activeEventsTab, setActiveEventsTab] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('http://localhost:5000/api/events')
      .then(res => res.json())
      .then(data => {
        const apiEvents = Array.isArray(data.events) ? data.events : [];
        const next = apiEvents.length > 0 ? apiEvents : seededEvents;
        setEvents(next);
        if (next.length > 0) setSelectedEventId(next[0].id);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch events:', err);
        setEvents(seededEvents);
        setSelectedEventId(seededEvents[0]?.id || null);
        setLoading(false);
      });
  }, []);

  const selectedEvent = useMemo(() => events.find((e) => e.id === selectedEventId) || null, [events, selectedEventId]);
  const canRegister = role === 'student';

  const alreadyRegisteredEvent = (eventObj) => eventObj.registrations?.some((reg) => reg.userId === userId) || false;
  const alreadyInTeamEvent = (eventObj) => eventObj.teams?.some((team) => team.members.some((m) => m.userId === userId)) || false;
  const isEventRegistered = (eventObj) => role === 'student' && (alreadyRegisteredEvent(eventObj) || alreadyInTeamEvent(eventObj));

  const upcomingEvents = useMemo(
    () => sortEventsByStartDate(events.filter(isUpcomingEvent)),
    [events]
  );
  const previousEvents = useMemo(
    () => sortEventsByEndDateDesc(events.filter((event) => !isUpcomingEvent(event))),
    [events]
  );

  const displayedEvents = useMemo(
    () => (activeEventsTab === 'upcoming' ? upcomingEvents : previousEvents),
    [activeEventsTab, upcomingEvents, previousEvents]
  );

  const handleEventForm = (event) => {
    const { name, value, files } = event.target;
    if (name === 'galleryImages') {
      const list = Array.from(files || []).slice(0, 12);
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
        setForm((prev) => ({ ...prev, galleryImages: encoded.filter(Boolean).slice(0, 12) }));
      });
      return;
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const createEvent = async (event) => {
    event.preventDefault();
    if (!form.title || !form.description || !form.date || !form.location) {
      setAdminMessage('Please fill title, description, date and location.');
      return;
    }

    const created = {
      title: String(form.title).trim(),
      description: String(form.description).trim(),
      date: form.date,
      location: String(form.location).trim(),
      galleryImages: Array.isArray(form.galleryImages) ? form.galleryImages.slice(0, 12) : [],
    };

    try {
      const token = localStorage.getItem('alumni_connect_token');
      const response = await fetch('http://localhost:5000/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(created),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.message || 'Failed to create event');
      }
      const data = await response.json();
      setEvents((prev) => [data.event, ...prev]);
      setSelectedEventId(data.event.id);
      setForm(emptyEvent);
      setAdminMessage('Event created successfully.');
    } catch (err) {
      setAdminMessage('Failed to create event: ' + err.message);
    }
  };

  const addComment = () => {
    if (!selectedEvent || !commentDraft.trim()) return;
    setEvents((prev) =>
      prev.map((event) =>
        event.id === selectedEvent.id
          ? { ...event, comments: [...event.comments, { id: Date.now(), user: userName, text: commentDraft.trim() }] }
          : event
      )
    );
    setCommentDraft('');
  };

  const toggleInterest = () => {
    if (!selectedEvent) return;
    setEvents((prev) =>
      prev.map((event) =>
        event.id === selectedEvent.id
          ? {
              ...event,
              interested: event.interested.includes(userId)
                ? event.interested.filter((id) => id !== userId)
                : [...event.interested, userId],
            }
          : event
      )
    );
  };

  const likeEvent = () => {
    if (!selectedEvent) return;
    setEvents((prev) => prev.map((event) => (event.id === selectedEvent.id ? { ...event, likes: event.likes + 1 } : event)));
  };

  const alreadyRegistered = (eventObj) => eventObj.registrations.some((reg) => reg.userId === userId);
  const alreadyInTeam = (eventObj) => eventObj.teams.some((team) => team.members.some((m) => m.userId === userId));

  const registerIndividual = (event) => {
    event.preventDefault();
    if (!selectedEvent) return;
    if (!individualReg.rollNo || !individualReg.name || !individualReg.department || !individualReg.email) {
      setRegMessage('Please fill all required fields.');
      return;
    }
    if (alreadyRegistered(selectedEvent) || alreadyInTeam(selectedEvent)) {
      setRegMessage('You are already registered for this event.');
      return;
    }
    setEvents((prev) =>
      prev.map((item) =>
        item.id === selectedEvent.id
          ? {
              ...item,
              registrations: [...item.registrations, { id: Date.now(), userId, mode: 'Individual', ...individualReg }],
            }
          : item
      )
    );
    const updated = {
      ...selectedEvent,
      registrations: [...selectedEvent.registrations, { id: Date.now(), userId, mode: 'Individual', ...individualReg }],
    };
    persistEventUpdate(updated);
    setRegMessage('Individual registration completed.');
    setIndividualReg({ ...emptyIndividualReg, name: userName });
  };

  const buildTeammates = (membersRaw) =>
    membersRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => ({ userId: -1 * (index + 1), name: line, email: `${line.replace(/\s+/g, '.').toLowerCase()}@team.local` }));

  const createTeam = (event) => {
    event.preventDefault();
    if (!selectedEvent) return;
    if (!teamCreate.teamName || !teamCreate.members.trim()) {
      setRegMessage('Provide team name and teammates.');
      return;
    }
    if (alreadyRegistered(selectedEvent) || alreadyInTeam(selectedEvent)) {
      setRegMessage('You are already part of a registration/team for this event.');
      return;
    }
    const teammates = buildTeammates(teamCreate.members);
    const totalCount = teammates.length + 1;
    if (selectedEvent.maxTeamSize && totalCount > selectedEvent.maxTeamSize) {
      setRegMessage(`Team size cannot exceed ${selectedEvent.maxTeamSize}.`);
      return;
    }
    if (selectedEvent.minTeamSize && totalCount < selectedEvent.minTeamSize) {
      setRegMessage(`Team size should be at least ${selectedEvent.minTeamSize}.`);
      return;
    }
    const teamId = Date.now();
    const teamCode = generateTeamCode();
    const team = {
      teamId,
      teamCode,
      teamName: teamCreate.teamName,
      leaderId: userId,
      members: [{ userId, name: userName, email: individualReg.email || 'leader@team.local' }, ...teammates],
      pendingRequests: [],
      notes: teamCreate.notes,
    };
    setEvents((prev) =>
      prev.map((item) =>
        item.id === selectedEvent.id
          ? {
              ...item,
              teams: [...item.teams, team],
              registrations: [...item.registrations, { id: Date.now() + 1, userId, mode: 'Team', teamId }],
            }
          : item
      )
    );
    const updated = {
      ...selectedEvent,
      teams: [...selectedEvent.teams, team],
      registrations: [...selectedEvent.registrations, { id: Date.now() + 1, userId, mode: 'Team', teamId }],
    };
    persistEventUpdate(updated);
    setRegMessage(`Team created successfully. Team Code: ${teamCode}`);
    setTeamCreate(emptyTeamCreate);
  };

  const requestJoinTeam = (event) => {
    event.preventDefault();
    if (!selectedEvent) return;
    const code = teamJoin.teamCode.trim().toUpperCase();
    if (!code) {
      setRegMessage('Enter valid team code.');
      return;
    }
    if (alreadyRegistered(selectedEvent) || alreadyInTeam(selectedEvent)) {
      setRegMessage('You are already part of this event.');
      return;
    }
    const team = selectedEvent.teams.find((t) => t.teamCode === code);
    if (!team) {
      setRegMessage('Team not found with this code.');
      return;
    }
    setEvents((prev) =>
      prev.map((item) =>
        item.id === selectedEvent.id
          ? {
              ...item,
              teams: item.teams.map((t) =>
                t.teamCode === code
                  ? { ...t, pendingRequests: [...t.pendingRequests, { userId, name: userName, email: individualReg.email || 'student@join.local' }] }
                  : t
              ),
            }
          : item
      )
    );
    const updated = {
      ...selectedEvent,
      teams: selectedEvent.teams.map((t) =>
        t.teamCode === code
          ? { ...t, pendingRequests: [...t.pendingRequests, { userId, name: userName, email: individualReg.email || 'student@join.local' }] }
          : t
      ),
    };
    persistEventUpdate(updated);
    setRegMessage('Join request sent to team leader.');
    setTeamJoin(emptyTeamJoin);
  };

  const decideJoinRequest = (teamId, requesterId, approve) => {
    if (!selectedEvent) return;
    const updated = {
      ...selectedEvent,
      teams: selectedEvent.teams.map((team) => {
        if (team.teamId !== teamId) return team;
        const requester = team.pendingRequests.find((r) => r.userId === requesterId);
        const remaining = team.pendingRequests.filter((r) => r.userId !== requesterId);
        if (!approve || !requester) return { ...team, pendingRequests: remaining };
        if (selectedEvent.maxTeamSize && team.members.length >= selectedEvent.maxTeamSize) {
          return { ...team, pendingRequests: remaining };
        }
        return { ...team, pendingRequests: remaining, members: [...team.members, requester] };
      }),
      registrations: approve
        ? [...selectedEvent.registrations, { id: Date.now(), userId: requesterId, mode: 'Team', teamId }]
        : selectedEvent.registrations,
    };
    setEvents((prev) =>
      prev.map((item) => (item.id === selectedEvent.id ? updated : item))
    );
    persistEventUpdate(updated);
  };

  const removeMember = (teamId, memberId) => {
    if (!selectedEvent) return;
    const updated = {
      ...selectedEvent,
      teams: selectedEvent.teams.map((team) =>
        team.teamId === teamId ? { ...team, members: team.members.filter((m) => m.userId !== memberId) } : team
      ),
      registrations: selectedEvent.registrations.filter((r) => !(r.teamId === teamId && r.userId === memberId)),
    };
    setEvents((prev) =>
      prev.map((item) => (item.id === selectedEvent.id ? updated : item))
    );
    persistEventUpdate(updated);
  };

  const submitFeedback = () => {
    if (!selectedEvent || !feedbackDraft.trim()) return;
    setEvents((prev) =>
      prev.map((item) =>
        item.id === selectedEvent.id
          ? { ...item, feedback: [...item.feedback, { id: Date.now(), user: userName, text: feedbackDraft.trim() }] }
          : item
      )
    );
    setFeedbackDraft('');
  };

  const leaderTeams = selectedEvent?.teams.filter((t) => t.leaderId === userId) || [];

  return (
    <div className="page-container">
      {role === 'admin' && (
        <div className="card hero-section" style={{ marginBottom: 24 }}>
          <h2>Admin Event Creation</h2>
          <form onSubmit={createEvent} className="form-grid">
            <label>Title*<input name="title" value={form.title} onChange={handleEventForm} required /></label>
            <label>Date*<input type="date" name="date" value={form.date} onChange={handleEventForm} required /></label>
            <label style={{ gridColumn: '1 / -1' }}>Location*<input name="location" value={form.location} onChange={handleEventForm} required placeholder="e.g. VCE Main Auditorium / Online" /></label>
            <label style={{ gridColumn: '1 / -1' }}>
              Description*
              <textarea name="description" rows="4" value={form.description} onChange={handleEventForm} required />
            </label>
            <label style={{ gridColumn: '1 / -1' }}>
              Gallery Images (up to 12)
              <input type="file" name="galleryImages" accept="image/*" multiple onChange={handleEventForm} />
            </label>
            {Array.isArray(form.galleryImages) && form.galleryImages.length > 0 && (
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
                {form.galleryImages.slice(0, 8).map((img, idx) => (
                  <img key={idx} src={img} alt={`preview-${idx}`} style={{ width: 110, height: 78, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border)' }} />
                ))}
              </div>
            )}
            <div style={{ gridColumn: '1 / -1' }}>
              <button className="button" type="submit">Create Event</button>
              {adminMessage && <p className="message-info" style={{ marginTop: 10 }}>{adminMessage}</p>}
            </div>
          </form>
        </div>
      )}

      <div className="card hero-section" style={{ marginBottom: 24 }}>
        <h1>Events</h1>
        <p className="muted">Browse upcoming and past events for all alumni, students, and teachers.</p>
        <div className="tabs-row" style={{ marginTop: 16 }}>
          <button
            className={activeEventsTab === 'upcoming' ? 'button' : 'button-outline'}
            type="button"
            onClick={() => setActiveEventsTab('upcoming')}
          >
            Upcoming Events
          </button>
          <button
            className={activeEventsTab === 'previous' ? 'button' : 'button-outline'}
            type="button"
            onClick={() => setActiveEventsTab('previous')}
          >
            Previous Events
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h2>{activeEventsTab === 'upcoming' ? 'Upcoming Events' : 'Previous Events'} ({displayedEvents.length})</h2>
        {displayedEvents.length > 0 ? (
          <div className="grid grid-3">
            {displayedEvents.map((event) => (
              <div key={event.id} className="card">
                {event.eventPoster ? <img src={event.eventPoster} alt={event.title} style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 10 }} /> : null}
                <h3>{event.title}</h3>
                <p className="muted">
                  {(event.date || event.startDate || 'TBD')}{' '}
                  {event.location || event.venue ? `• ${event.location || event.venue}` : ''}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                  {isEventRegistered(event) && <span className="pill" style={{ background: 'rgba(40, 167, 69, 0.12)', color: '#218838' }}>Registered</span>}
                </div>
                <p>{event.shortDescription}</p>
                <button className="button-outline" type="button" onClick={() => navigate(`/events/${event.id}`)}>View Details</button>
              </div>
            ))}
          </div>
        ) : (
          <p>{activeEventsTab === 'upcoming' ? 'No upcoming events available yet.' : 'No previous events are available.'}</p>
        )}
      </div>
    </div>
  );
}
