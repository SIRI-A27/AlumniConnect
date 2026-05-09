const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { users } = require('../utils/db');

const router = express.Router();

router.post('/register', async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    branch,
    passingYear,
    college,
    gender,
    rollNo,
    currentProfession,
    skills,
    about,
    mentorshipAvailable,
    designation,
    joiningYear,
  } = req.body;

  const exists = users.find((user) => user.email === email);
  if (exists) return res.status(400).json({ message: 'Email already in use' });

  const hashed = await bcrypt.hash(password, 10);
  const user = {
    id: users.length + 1,
    name,
    email,
    password: hashed,
    role: role || 'student',
    branch,
    passingYear,
    college,
    gender,
    rollNo,
    currentProfession: role === 'alumni' ? currentProfession : null,
    skills: skills ? skills.split(',').map((skill) => skill.trim()).filter(Boolean) : [],
    about,
    mentorshipAvailable: role === 'alumni' ? mentorshipAvailable !== false : false,
    designation: role === 'teacher' ? designation : null,
    joiningYear: role === 'teacher' ? joiningYear : null,
    points: 0,
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  res.status(201).json({ message: 'Registration successful' });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = users.find((item) => item.email === email);
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const matched = await bcrypt.compare(password, user.password);
  if (!matched) return res.status(401).json({ message: 'Invalid credentials' });

  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET || 'secret', {
    expiresIn: '7d',
  });

  res.json({ token, user: { id: user.id, name: user.name, role: user.role } });
});

module.exports = router;
