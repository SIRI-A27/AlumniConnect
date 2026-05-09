const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('passport');
require('dotenv').config();
const authRoutes = require('./routes/auth');
const oauthRoutes = require('./routes/oauth');
const alumniRoutes = require('./routes/alumni');
const eventRoutes = require('./routes/events');
const donationRoutes = require('./routes/donations');
const profileRoutes = require('./routes/profile');
const storyRoutes = require('./routes/stories');
const communityRoutes = require('./routes/community');
const notificationRoutes = require('./routes/notifications');
const messageRoutes = require('./routes/messages');
const adminRoutes = require('./routes/admin');
const teacherRoutes = require('./routes/teachers');
const authMiddleware = require('./middleware/authMiddleware');

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));

// Session configuration for Passport
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }, // Set to true if using HTTPS
  })
);

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

app.get('/', (req, res) => {
  res.send({ message: 'Alumni Connect API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/oauth', oauthRoutes);
app.use('/api/alumni', authMiddleware, alumniRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/donations', authMiddleware, donationRoutes);
app.use('/api/profile', authMiddleware, profileRoutes);
app.use('/api/stories', authMiddleware, storyRoutes);
app.use('/api/community', authMiddleware, communityRoutes);
app.use('/api/notifications', authMiddleware, notificationRoutes);
app.use('/api/messages', authMiddleware, messageRoutes);
app.use('/api/admin', authMiddleware, adminRoutes);
app.use('/api/teacher', authMiddleware, teacherRoutes);

// LinkedIn specific route
app.get('/auth/linkedin', passport.authenticate('linkedin', { state: true }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
