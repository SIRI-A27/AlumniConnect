const express = require('express');
const { users, mentorships, notifications } = require('../utils/db');
const router = express.Router();

router.get('/', (req, res) => {
  const { year, branch, company, skill, profession, location, query } = req.query;
  let results = users.filter((user) => user.role === 'alumni');

  if (year) results = results.filter((item) => item.passingYear === year);
  if (branch) results = results.filter((item) => item.branch?.toLowerCase() === branch.toLowerCase());
  if (company) results = results.filter((item) => item.company?.toLowerCase().includes(company.toLowerCase()));
  if (profession) {
    const professionKey = profession.toLowerCase();
    results = results.filter((item) =>
      [item.profession, item.currentProfession, item.company]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(professionKey))
    );
  }
  if (location) {
    const locationKey = location.toLowerCase();
    results = results.filter((item) =>
      String(item.location || '').toLowerCase().includes(locationKey)
    );
  }
  if (skill) results = results.filter((item) => item.skills?.some((s) => s.toLowerCase().includes(skill.toLowerCase())));
  if (query) {
    const keyword = query.toLowerCase().trim();
    results = results.filter((item) => {
      const searchable = [
        item.name,
        item.company,
        item.profession,
        item.currentProfession,
        item.location,
        item.branch,
        item.passingYear,
        item.rollNo,
        ...(item.skills || []),
      ]
        .filter(Boolean)
        .map((value) => String(value).toLowerCase());

      return searchable.some((value) => value.includes(keyword));
    });
  }

  res.json({ results });
});

router.get('/mentorship', (req, res) => {
  const userId = req.user.id;
  const role = req.user.role;

  let results = mentorships;
  if (role === 'student') {
    results = mentorships.filter((item) => item.studentId === userId);
  } else if (role === 'alumni') {
    results = mentorships.filter((item) => item.mentorId === userId);
  } else {
    results = mentorships.filter((item) => item.studentId === userId || item.mentorId === userId);
  }

  const mentorshipsWithNames = results.map((item) => ({
    ...item,
    mentorName: users.find((user) => user.id === item.mentorId)?.name || '',
    studentName: users.find((user) => user.id === item.studentId)?.name || '',
  }));

  res.json({ mentorships: mentorshipsWithNames });
});

router.post('/mentorship', (req, res) => {
  const { mentorId, message } = req.body;
  const studentId = req.user.id;
  const mentorship = {
    id: mentorships.length + 1,
    mentorId,
    studentId,
    message,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  mentorships.push(mentorship);

  // Create notification for alumni
  const student = users.find(u => u.id === studentId);
  notifications.push({
    id: notifications.length + 1,
    userId: mentorId,
    role: 'alumni',
    title: 'New Mentorship Request',
    message: `${student?.name || 'A student'} has requested mentorship: "${message}"`,
    type: 'mentorship_request',
    mentorshipId: mentorship.id,
    createdAt: new Date().toISOString(),
  });

  res.status(201).json({ message: 'Mentorship request sent' });
});

router.post('/mentorship/:id/respond', (req, res) => {
  const mentorship = mentorships.find((item) => item.id === parseInt(req.params.id, 10));
  if (!mentorship) return res.status(404).json({ message: 'Request not found' });
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  mentorship.status = status;

  // Create notification for student
  const alumni = users.find(u => u.id === mentorship.mentorId);
  notifications.push({
    id: notifications.length + 1,
    userId: mentorship.studentId,
    role: 'student',
    title: `Mentorship Request ${status}`,
    message: `${alumni?.name || 'An alumni'} has ${status} your mentorship request.`,
    type: 'mentorship_response',
    mentorshipId: mentorship.id,
    createdAt: new Date().toISOString(),
  });

  res.json({ message: `Mentorship ${status}` });
});

router.delete('/mentorship/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const index = mentorships.findIndex((item) => item.id === id);
  if (index === -1) return res.status(404).json({ message: 'Request not found' });
  const mentorship = mentorships[index];
  // Only allow student to cancel their own pending request
  if (mentorship.studentId !== parseInt(req.user.id, 10) || mentorship.status !== 'pending') {
    return res.status(403).json({ message: 'Cannot cancel this request' });
  }
  mentorships.splice(index, 1);
  res.json({ message: 'Request cancelled' });
});


module.exports = router;
