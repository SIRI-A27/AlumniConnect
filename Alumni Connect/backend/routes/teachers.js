const express = require('express');
const { messages, users } = require('../utils/db');
const router = express.Router();

// Get active chats for a teacher
router.get('/chats', (req, res) => {
  const teacherId = req.user.id;
  
  // Find all unique alumni the teacher has chatted with
  const chatPartnersMap = {};
  
  messages.forEach((msg) => {
    if (msg.isTeacherChat) {
      let partnerId = null;
      
      if (msg.senderId === teacherId) {
        partnerId = msg.recipientId;
      } else if (msg.recipientId === teacherId) {
        partnerId = msg.senderId;
      }
      
      if (partnerId) {
        const partner = users.find(u => u.id === partnerId);
        if (!chatPartnersMap[partnerId]) {
          chatPartnersMap[partnerId] = {
            userId: partnerId,
            userName: partner?.name || 'Unknown',
            userProfession: partner?.currentProfession || partner?.company || 'N/A',
            lastMessageTime: msg.createdAt,
          };
        } else {
          // Update to latest message time
          chatPartnersMap[partnerId].lastMessageTime = msg.createdAt;
        }
      }
    }
  });
  
  const chats = Object.values(chatPartnersMap).sort((a, b) => 
    new Date(b.lastMessageTime) - new Date(a.lastMessageTime)
  );
  
  res.json({ chats });
});

module.exports = router;
