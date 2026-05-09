const express = require('express');
const { users } = require('../utils/db');
const router = express.Router();

router.get('/me', (req, res) => {
  const currentUser = users.find((item) => item.id === req.user.id);
  if (!currentUser) return res.status(404).json({ message: 'User not found' });
  const { password, ...profile } = currentUser;
  res.json({ profile });
});

router.put('/me', (req, res) => {
  const currentUser = users.find((item) => item.id === req.user.id);
  if (!currentUser) return res.status(404).json({ message: 'User not found' });
  const updates = req.body;
  Object.assign(currentUser, updates);
  const { password, ...profile } = currentUser;
  res.json({ message: 'Profile updated', profile });
});

module.exports = router;
