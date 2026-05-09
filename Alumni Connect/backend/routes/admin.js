const express = require('express');
const { users, events, donations, mentorships, messages } = require('../utils/db');
const router = express.Router();

router.get('/stats', (req, res) => {
  const totalUsers = users.length;
  const students = users.filter((u) => u.role === 'student').length;
  const alumni = users.filter((u) => u.role === 'alumni').length;
  const teachers = users.filter((u) => u.role === 'teacher').length;
  const admins = users.filter((u) => u.role === 'admin').length;
  const totalEvents = events.length;
  const eventParticipation = events.reduce((count, event) => {
    const attendeesCount = Array.isArray(event.attendees) ? event.attendees.length : 0;
    const registrationsCount = Array.isArray(event.registrations) ? event.registrations.length : 0;
    const teamMemberCount = Array.isArray(event.teams)
      ? event.teams.reduce((sum, team) => sum + (Array.isArray(team.members) ? team.members.length : 0), 0)
      : 0;

    // Prefer the richer registration/team model when present, but keep backwards compatibility.
    const participation = registrationsCount > 0 || teamMemberCount > 0 ? registrationsCount : attendeesCount;
    return count + participation;
  }, 0);
  const totalDonations = donations.reduce((sum, item) => sum + item.amount, 0);
  const mentorshipPending = mentorships.filter((item) => item.status === 'pending').length;
  const mentorshipAccepted = mentorships.filter((item) => item.status === 'accepted').length;
  const mentorshipRejected = mentorships.filter((item) => item.status === 'rejected').length;
  const activeConnections = mentorshipAccepted;
  const chatActivity = messages.length;

  res.json({
    totalUsers,
    students,
    alumni,
    teachers,
    admins,
    totalEvents,
    eventParticipation,
    totalDonations,
    mentorshipPending,
    mentorshipAccepted,
    mentorshipRejected,
    activeConnections,
    chatActivity,
  });
});

router.get('/users', (req, res) => {
  res.json({ users });
});

router.get('/mentorships', (req, res) => {
  res.json({ mentorships });
});

router.post('/events', (req, res) => {
  const { title, description, date, location, studentLimit } = req.body;
  const event = {
    id: events.length + 1,
    title,
    description,
    date,
    location,
    studentLimit: studentLimit ? parseInt(studentLimit) : null,
    attendees: [],
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
  };
  events.push(event);
  res.status(201).json({ message: 'Event created', event });
});

router.get('/events/:id', (req, res) => {
  const event = events.find(e => e.id === parseInt(req.params.id));
  if (!event) return res.status(404).json({ message: 'Event not found' });
  
  const attendees = event.attendees.map(attendee => {
    const user = users.find(u => u.id === attendee.userId);
    return user ? { 
      id: user.id, 
      name: user.name, 
      email: user.email, 
      role: user.role, 
      branch: user.branch, 
      company: user.company,
      rollNo: attendee.rollNo,
      department: attendee.department,
      year: attendee.year,
      phone: attendee.phone,
      joinedAt: attendee.joinedAt,
    } : null;
  }).filter(Boolean);
  
  const analysis = {
    totalAttendees: attendees.length,
    studentLimit: event.studentLimit,
    currentStudentCount: attendees.filter(a => a.role === 'student').length,
    byRole: {
      student: attendees.filter(a => a.role === 'student').length,
      alumni: attendees.filter(a => a.role === 'alumni').length,
      teacher: attendees.filter(a => a.role === 'teacher').length,
      admin: attendees.filter(a => a.role === 'admin').length,
    },
    byDepartment: {},
  };
  
  attendees.forEach(attendee => {
    if (attendee.branch || attendee.department) {
      const dept = attendee.branch || attendee.department;
      analysis.byDepartment[dept] = (analysis.byDepartment[dept] || 0) + 1;
    }
  });
  
  res.json({ event, attendees, analysis });
});

module.exports = router;
