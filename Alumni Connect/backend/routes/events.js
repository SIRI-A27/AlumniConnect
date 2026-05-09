const express = require('express');
const { users, events, notifications, communityPosts } = require('../utils/db');
const authMiddleware = require('../middleware/authMiddleware');
const router = express.Router();

function requireAdmin(req, res) {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ message: 'Admin access required' });
    return false;
  }
  return true;
}

function requireAlumni(req, res) {
  if (req.user?.role !== 'alumni') {
    res.status(403).json({ message: 'Alumni access required' });
    return false;
  }
  return true;
}

function toInt(value, fallback = 0) {
  const num = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function computeRegistrationCounts(event) {
  const registrations = Array.isArray(event.registrations) ? event.registrations : [];
  const teams = Array.isArray(event.teams) ? event.teams : [];

  const individual = registrations.filter((r) => r.mode === 'Individual').length;
  const teamMembers = registrations.filter((r) => r.mode === 'Team').length;
  const teamCount = teams.length || new Set(registrations.filter((r) => r.mode === 'Team' && r.teamId).map((r) => r.teamId)).size;
  const participants = individual + teamMembers;

  return { individual, teams: teamCount, teamMembers, participants };
}

function ensureEventCollections(event) {
  if (!Array.isArray(event.registrations)) event.registrations = [];
  if (!Array.isArray(event.teams)) event.teams = [];
  if (!Array.isArray(event.galleryImages)) event.galleryImages = [];
  if (!Array.isArray(event.responses)) event.responses = [];
  if (!Array.isArray(event.rsvp)) event.rsvp = [];
  if (!event.winners || typeof event.winners !== 'object') {
    event.winners = { first: '', second: '', third: '' };
  }
  return event;
}

function normalizeResponseStatus(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'attending' || s === 'attend') return 'attending';
  if (s === 'not attending' || s === 'not_attending' || s === 'not-attending' || s === 'not attend') return 'not attending';
  return '';
}

function syncResponses(event) {
  ensureEventCollections(event);

  // Prefer event.responses as source of truth, but accept legacy event.rsvp.
  if (event.responses.length === 0 && event.rsvp.length > 0) {
    event.responses = event.rsvp
      .map((r) => ({
        userId: r.userId,
        status: normalizeResponseStatus(r.status),
      }))
      .filter((r) => r.userId && r.status);
  }

  // Ensure one response per alumni (dedupe by userId; keep latest).
  if (event.responses.length > 1) {
    const byUser = new Map();
    event.responses.forEach((r) => {
      const userId = r?.userId;
      const status = normalizeResponseStatus(r?.status);
      if (!userId || !status) return;
      byUser.set(userId, { userId, status });
    });
    event.responses = Array.from(byUser.values());
  }

  // Keep legacy alias in sync for any older UI/code.
  event.rsvp = event.responses.map((r) => ({
    userId: r.userId,
    status: r.status === 'attending' ? 'attend' : 'not attend',
  }));

  return event;
}

router.get('/', (req, res) => {
  const enriched = events.map((event) => {
    syncResponses(event);
    return {
      ...event,
      registrationCounts: computeRegistrationCounts(event),
    };
  });
  res.json({ events: enriched });
});

router.post('/', authMiddleware, (req, res) => {
  if (!requireAdmin(req, res)) return;
  const eventData = req.body;
  const newEvent = syncResponses(
    ensureEventCollections({
      id: events.length + 1,
      ...eventData,
      title: String(eventData?.title || '').trim(),
      description: String(eventData?.description || eventData?.shortDescription || '').trim(),
      date: eventData?.date || eventData?.startDate || '',
      location: String(eventData?.location || eventData?.venue || '').trim(),
      createdBy: req.user.id,
      attendees: [],
    })
  );
  events.push(newEvent);

  // Notify all users about the new event
  users.forEach(user => {
    notifications.push({
      id: notifications.length + 1,
      userId: user.id,
      title: 'New Event Posted',
      message: `${req.user.name} (${req.user.role}) posted a new event: "${newEvent.title}" on ${new Date(newEvent.startDate).toLocaleDateString()}`,
      read: false,
      createdAt: new Date().toISOString(),
    });
  });

  res.status(201).json({ message: 'Event created successfully', event: newEvent });
});

// Admin: edit base event fields (title/description/date/location + legacy fields if provided)
router.put('/:eventId', authMiddleware, (req, res) => {
  if (!requireAdmin(req, res)) return;
  const event = events.find((item) => item.id === parseInt(req.params.eventId, 10));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  ensureEventCollections(event);

  const body = req.body || {};
  if (body.title != null) event.title = String(body.title).trim();
  if (body.description != null) event.description = String(body.description).trim();
  if (body.date != null) {
    event.date = body.date;
    // Keep compatibility with existing UI fields.
    event.startDate = body.startDate || body.date;
  }
  if (body.location != null) {
    event.location = String(body.location).trim();
    event.venue = body.venue || body.location;
  }

  // Allow updating any existing event fields without breaking older UI.
  Object.keys(body).forEach((k) => {
    if (['id', 'createdBy', 'responses', 'rsvp', 'registrations', 'teams'].includes(k)) return;
    if (body[k] !== undefined) event[k] = body[k];
  });

  event.updatedAt = new Date().toISOString();
  syncResponses(event);
  res.json({ message: 'Event updated successfully', event: { ...event, registrationCounts: computeRegistrationCounts(event) } });
});

// Admin: delete event
router.delete('/:eventId', authMiddleware, (req, res) => {
  if (!requireAdmin(req, res)) return;
  const id = parseInt(req.params.eventId, 10);
  const index = events.findIndex((item) => item.id === id);
  if (index === -1) return res.status(404).json({ message: 'Event not found' });
  const removed = events.splice(index, 1)[0];
  res.json({ message: 'Event deleted successfully', event: removed });
});

// Alumni: respond (Attend / Not Attend) and update response
router.post('/:eventId/respond', authMiddleware, (req, res) => {
  if (!requireAlumni(req, res)) return;
  const event = events.find((item) => item.id === parseInt(req.params.eventId, 10));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  syncResponses(event);

  const status = normalizeResponseStatus(req.body?.status);
  if (!status) return res.status(400).json({ message: 'Invalid status. Use "attending" or "not attending".' });

  const existingIndex = event.responses.findIndex((r) => r.userId === req.user.id);
  const payload = { userId: req.user.id, status };
  if (existingIndex >= 0) {
    event.responses[existingIndex] = payload;
  } else {
    event.responses.push(payload);
  }
  syncResponses(event);

  res.json({
    message: 'Response saved',
    event: { ...event, registrationCounts: computeRegistrationCounts(event) },
    response: payload,
  });
});

// Individual registration (legacy endpoint kept for compatibility)
router.post('/:eventId/attend', authMiddleware, (req, res) => {
  const event = events.find((item) => item.id === parseInt(req.params.eventId, 10));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  
  ensureEventCollections(event);

  // Check if user is already registered individually or in a team
  const alreadyRegistered = event.registrations.some(reg => reg.userId === req.user.id) ||
                            event.teams.some(team => team.members && team.members.some(m => m.userId === req.user.id));
                            
  if (alreadyRegistered) {
    return res.status(400).json({ message: 'Already registered for this event' });
  }
  
  const { mode, rollNo, name, department, email, phone, college, branch, notes } = req.body;
  
  if (mode === 'Individual') {
    event.registrations.push({
      id: Date.now(),
      userId: req.user.id,
      mode: 'Individual',
      rollNo,
      name,
      department: department || branch || '',
      branch: branch || department || '',
      college: college || '',
      email,
      phone: phone || '',
      notes,
      joinedAt: new Date().toISOString(),
    });
  }
  
  res.json({ message: 'Registration successful', event: { ...event, registrationCounts: computeRegistrationCounts(event) } });
});

// Unified registration endpoint (Individual / Team create / Team join)
router.post('/:eventId/register', authMiddleware, (req, res) => {
  const event = events.find((item) => item.id === parseInt(req.params.eventId, 10));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  ensureEventCollections(event);

  const action = String(req.body?.action || '').trim(); // 'individual' | 'team_create' | 'team_join'
  if (!action) return res.status(400).json({ message: 'Registration action is required' });

  const alreadyRegistered =
    event.registrations.some((reg) => reg.userId === req.user.id) ||
    event.teams.some((team) => (team.members || []).some((m) => m.userId === req.user.id));

  if (alreadyRegistered) {
    return res.status(400).json({ message: 'Already registered for this event' });
  }

  if (action === 'individual') {
    const { rollNo, name, email, phone, branch, college, notes } = req.body || {};
    if (!rollNo || !name || !email) {
      return res.status(400).json({ message: 'rollNo, name, and email are required' });
    }
    event.registrations.push({
      id: Date.now(),
      userId: req.user.id,
      mode: 'Individual',
      rollNo: String(rollNo || '').trim(),
      name: String(name || '').trim(),
      email: normalizeEmail(email),
      phone: String(phone || '').trim(),
      branch: String(branch || '').trim(),
      college: String(college || '').trim(),
      notes: String(notes || '').trim(),
      joinedAt: new Date().toISOString(),
    });
    return res.json({
      message: 'Individual registration successful',
      event: { ...event, registrationCounts: computeRegistrationCounts(event) },
    });
  }

  if (action === 'team_create') {
    const { teamName, members, notes } = req.body || {};
    const participationMode = String(event.participationMode || 'Individual');
    if (participationMode === 'Individual') {
      return res.status(400).json({ message: 'This event does not allow team registrations' });
    }

    if (!teamName || !Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ message: 'teamName and members[] are required' });
    }

    const normalizedMembers = members
      .map((m) => ({
        userId: m.userId ? toInt(m.userId) : null,
        name: String(m.name || '').trim(),
        email: normalizeEmail(m.email),
        phone: String(m.phone || '').trim(),
        branch: String(m.branch || '').trim(),
        college: String(m.college || '').trim(),
        rollNo: String(m.rollNo || '').trim(),
      }))
      .filter((m) => m.name && m.email);

    if (normalizedMembers.length === 0) {
      return res.status(400).json({ message: 'At least one valid member (name + email) is required' });
    }

    const teamSize = normalizedMembers.length;
    if (event.maxTeamSize && teamSize > toInt(event.maxTeamSize)) {
      return res.status(400).json({ message: `Team size cannot exceed ${event.maxTeamSize}` });
    }
    if (event.minTeamSize && teamSize < toInt(event.minTeamSize)) {
      return res.status(400).json({ message: `Team size must be at least ${event.minTeamSize}` });
    }

    const teamId = Date.now();
    const teamCode = Math.random().toString(36).slice(2, 8).toUpperCase();
    const team = {
      teamId,
      teamCode,
      teamName: String(teamName || '').trim(),
      leaderId: req.user.id,
      members: normalizedMembers.map((m) => ({ ...m, teamId })),
      notes: String(notes || '').trim(),
      createdAt: new Date().toISOString(),
    };
    event.teams.push(team);

    team.members.forEach((member) => {
      event.registrations.push({
        id: Date.now() + Math.floor(Math.random() * 1000),
        userId: member.userId || req.user.id,
        mode: 'Team',
        teamId,
        teamName: team.teamName,
        name: member.name,
        email: member.email,
        phone: member.phone,
        branch: member.branch,
        college: member.college,
        rollNo: member.rollNo,
        joinedAt: new Date().toISOString(),
      });
    });

    return res.json({
      message: 'Team created successfully',
      team: { teamId, teamCode, teamName: team.teamName },
      event: { ...event, registrationCounts: computeRegistrationCounts(event) },
    });
  }

  if (action === 'team_join') {
    const { teamCode, member } = req.body || {};
    const code = String(teamCode || '').trim().toUpperCase();
    if (!code) return res.status(400).json({ message: 'teamCode is required' });
    const team = event.teams.find((t) => String(t.teamCode || '').toUpperCase() === code);
    if (!team) return res.status(404).json({ message: 'Team not found' });

    const memberObj = member || {};
    const joined = {
      userId: req.user.id,
      name: String(memberObj.name || req.user.name || '').trim(),
      email: normalizeEmail(memberObj.email || req.user.email),
      phone: String(memberObj.phone || '').trim(),
      branch: String(memberObj.branch || req.user.branch || '').trim(),
      college: String(memberObj.college || req.user.college || '').trim(),
      rollNo: String(memberObj.rollNo || req.user.rollNo || '').trim(),
      teamId: team.teamId,
    };
    if (!joined.name || !joined.email) {
      return res.status(400).json({ message: 'Member name and email are required' });
    }

    const emailTaken = (team.members || []).some((m) => normalizeEmail(m.email) === joined.email);
    if (emailTaken) return res.status(400).json({ message: 'Member already in team' });

    if (event.maxTeamSize && (team.members || []).length >= toInt(event.maxTeamSize)) {
      return res.status(400).json({ message: `Team already has ${event.maxTeamSize} members` });
    }

    team.members = team.members || [];
    team.members.push(joined);
    event.registrations.push({
      id: Date.now(),
      userId: joined.userId,
      mode: 'Team',
      teamId: team.teamId,
      teamName: team.teamName,
      name: joined.name,
      email: joined.email,
      phone: joined.phone,
      branch: joined.branch,
      college: joined.college,
      rollNo: joined.rollNo,
      joinedAt: new Date().toISOString(),
    });

    return res.json({
      message: 'Joined team successfully',
      event: { ...event, registrationCounts: computeRegistrationCounts(event) },
    });
  }

  return res.status(400).json({ message: 'Unknown registration action' });
});

// Admin: list registrations/participants (search + filters + pagination)
router.get('/:eventId/participants', authMiddleware, (req, res) => {
  if (!requireAdmin(req, res)) return;
  const event = events.find((item) => item.id === parseInt(req.params.eventId, 10));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  ensureEventCollections(event);

  const q = String(req.query.q || '').trim().toLowerCase();
  const mode = String(req.query.mode || '').trim(); // 'Individual' | 'Team' | ''
  const page = Math.max(1, toInt(req.query.page, 1));
  const pageSize = Math.min(50, Math.max(5, toInt(req.query.pageSize, 10)));

  let rows = event.registrations.map((r) => ({
    id: r.id,
    mode: r.mode,
    name: r.name || '',
    email: r.email || '',
    phone: r.phone || '',
    branch: r.branch || r.department || '',
    college: r.college || '',
    rollNo: r.rollNo || '',
    teamId: r.teamId || null,
    teamName: r.teamName || '',
    joinedAt: r.joinedAt,
  }));

  if (mode) rows = rows.filter((r) => r.mode === mode);
  if (q) {
    rows = rows.filter((r) => {
      const hay = `${r.name} ${r.email} ${r.phone} ${r.branch} ${r.college} ${r.rollNo} ${r.teamName}`.toLowerCase();
      return hay.includes(q);
    });
  }

  rows.sort((a, b) => new Date(b.joinedAt || 0) - new Date(a.joinedAt || 0));

  const total = rows.length;
  const start = (page - 1) * pageSize;
  const paged = rows.slice(start, start + pageSize);

  res.json({
    eventId: event.id,
    counts: computeRegistrationCounts(event),
    page,
    pageSize,
    total,
    participants: paged,
  });
});

// Admin: list alumni responses (Attend / Not Attend) with user details
router.get('/:eventId/responses', authMiddleware, (req, res) => {
  if (!requireAdmin(req, res)) return;
  const event = events.find((item) => item.id === parseInt(req.params.eventId, 10));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  syncResponses(event);

  const q = String(req.query.q || '').trim().toLowerCase();
  const statusFilter = normalizeResponseStatus(req.query.status); // '' | 'attending' | 'not attending'

  let rows = event.responses
    .map((r) => {
      const user = users.find((u) => u.id === r.userId);
      return {
        userId: r.userId,
        status: r.status,
        name: user?.name || `User ${r.userId}`,
        email: user?.email || '',
        branch: user?.branch || '',
        passingYear: user?.passingYear || '',
        college: user?.college || '',
      };
    })
    .filter((r) => r.status);

  if (statusFilter) rows = rows.filter((r) => r.status === statusFilter);
  if (q) {
    rows = rows.filter((r) => {
      const hay = `${r.name} ${r.email} ${r.branch} ${r.passingYear} ${r.college}`.toLowerCase();
      return hay.includes(q);
    });
  }

  rows.sort((a, b) => String(a.name).localeCompare(String(b.name)));

  res.json({
    eventId: event.id,
    total: rows.length,
    responses: rows,
  });
});

// Admin: update event results + images + summary
router.put('/:eventId/admin-update', authMiddleware, (req, res) => {
  if (!requireAdmin(req, res)) return;
  const event = events.find((item) => item.id === parseInt(req.params.eventId, 10));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  ensureEventCollections(event);

  const winners = req.body?.winners || {};
  const summary = String(req.body?.summary || '').trim();
  const images = Array.isArray(req.body?.images) ? req.body.images.filter(Boolean) : [];

  event.winners = {
    first: String(winners.first || '').trim(),
    second: String(winners.second || '').trim(),
    third: String(winners.third || '').trim(),
  };
  event.eventSummary = summary;
  if (images.length) {
    event.galleryImages = images.slice(0, 12); // guard
  }
  event.status = event.status || 'Completed';
  event.updatedAt = new Date().toISOString();

  res.json({ message: 'Event updated', event: { ...event, registrationCounts: computeRegistrationCounts(event) } });
});

// Admin: post event update to community + sync on event
router.post('/:eventId/post-update', authMiddleware, (req, res) => {
  if (!requireAdmin(req, res)) return;
  const event = events.find((item) => item.id === parseInt(req.params.eventId, 10));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  ensureEventCollections(event);

  const winners = req.body?.winners || event.winners || {};
  const summary = String(req.body?.summary || event.eventSummary || '').trim();
  const images = Array.isArray(req.body?.images) ? req.body.images.filter(Boolean) : (event.galleryImages || []);

  const post = {
    id: communityPosts.length + 1,
    authorName: req.user.name,
    authorRole: req.user.role,
    authorId: req.user.id,
    type: 'event-update',
    topic: 'Event Update',
    title: `${event.title} — Results`,
    eventId: event.id,
    eventDate: event.startDate || '',
    winners: {
      first: String(winners.first || '').trim(),
      second: String(winners.second || '').trim(),
      third: String(winners.third || '').trim(),
    },
    images: images.slice(0, 12),
    content: summary || 'Event update posted.',
    createdAt: new Date().toISOString(),
    likes: [],
    comments: [],
  };
  communityPosts.unshift(post);

  event.postedToCommunityAt = post.createdAt;
  event.lastCommunityPostId = post.id;
  event.winners = post.winners;
  event.eventSummary = post.content;
  event.galleryImages = post.images;

  users.forEach((user) => {
    notifications.push({
      id: notifications.length + 1,
      userId: user.id,
      title: 'Event Update Posted',
      message: `${req.user.name} posted an event update: "${event.title}"`,
      read: false,
      createdAt: new Date().toISOString(),
    });
  });

  res.status(201).json({ message: 'Posted to community', post, event: { ...event, registrationCounts: computeRegistrationCounts(event) } });
});

module.exports = router;
