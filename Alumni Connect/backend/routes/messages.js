const express = require('express');
const { messages, mentorships, users } = require('../utils/db');
const router = express.Router();

router.get('/', (req, res) => {
  const { withUserId } = req.query;
  const userId = req.user.id;
  const chat = messages.filter((message) => {
    return (
      (message.senderId === userId && message.recipientId === parseInt(withUserId, 10)) ||
      (message.recipientId === userId && message.senderId === parseInt(withUserId, 10))
    );
  }).map((message) => {
    const sender = users.find(u => u.id === message.senderId);
    return {
      ...message,
      senderName: sender?.name || sender?.email || 'Unknown User'
    };
  });
  res.json({ chat });
});

router.post('/', (req, res) => {
  const { recipientId, text, isTeacherChat } = req.body;
  const recipient = users.find(u => u.id === recipientId);
  
  // Allow teacher-alumni chats
  if (isTeacherChat) {
    const isTeacher = req.user.role === 'teacher';
    const recipientIsAlumni = recipient?.role === 'alumni';
    
    if (!isTeacher || !recipientIsAlumni) {
      return res.status(403).json({ message: 'Teacher chat is only allowed between teachers and alumni' });
    }
  } else {
    // For mentorship chats, require accepted mentorship
    const connectionExists = mentorships.some(
      (item) =>
        ((item.mentorId === req.user.id && item.studentId === recipientId) ||
          (item.studentId === req.user.id && item.mentorId === recipientId)) &&
        item.status === 'accepted'
    );
    if (!connectionExists) {
      return res.status(403).json({ message: 'Chat is allowed only between accepted mentor-mentee pairs' });
    }
  }

  const newMessage = {
    id: messages.length + 1,
    senderId: req.user.id,
    recipientId,
    text,
    isTeacherChat: isTeacherChat || false,
    createdAt: new Date().toISOString(),
  };
  messages.push(newMessage);

  if (req.user.role === 'alumni') {
    req.user.points = (req.user.points || 0) + 1;
  }

  res.status(201).json({ message: 'Message sent', newMessage });
});

module.exports = router;
