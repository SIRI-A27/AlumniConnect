const express = require('express');
const { notifications } = require('../utils/db');
const router = express.Router();

router.get('/', (req, res) => {
  const userNotifications = notifications.filter((item) => item.userId === req.user.id || item.role === req.user.role);
  res.json({ notifications: userNotifications });
});

router.post('/', (req, res) => {
  const { title, message, role, userId } = req.body;
  notifications.push({
    id: notifications.length + 1,
    userId: userId || null,
    role: role || null,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ message: 'Notification created' });
});

module.exports = router;
