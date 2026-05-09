const express = require('express');
const { stories, users, notifications } = require('../utils/db');
const router = express.Router();

router.get('/', (req, res) => {
  const enriched = stories.map((story) => {
    const author = users.find((user) => user.id === story.userId);
    return {
      ...story,
      authorName: author?.name || story.authorName || 'Alumni',
      authorEmail: author?.email || '',
    };
  });
  res.json({ stories: enriched });
});

router.get('/:id', (req, res) => {
  const story = stories.find((item) => item.id === parseInt(req.params.id, 10));
  if (!story) return res.status(404).json({ message: 'Story not found' });
  const author = users.find((user) => user.id === story.userId);
  res.json({
    story: {
      ...story,
      authorName: author?.name || story.authorName || 'Alumni',
      authorEmail: author?.email || '',
    },
  });
});

router.post('/', (req, res) => {
  if (req.user.role !== 'alumni') {
    return res.status(403).json({ message: 'Only alumni can post success stories' });
  }

  const {
    title,
    authorName,
    graduationYear,
    currentRoleCompany,
    profilePhoto,
    shortSummary,
    background,
    turningPoints,
    challenges,
    overcomingChallenges,
    internships,
    certifications,
    awards,
    projects,
    technicalSkills,
    softSkills,
    preparationStrategy,
    mistakesToAvoid,
    resourcesUsed,
    motivationalMessage,
    mediaImages,
    videoLink,
    categories,
    availableForMentorship,
    openToContact,
  } = req.body;

  if (!title || !shortSummary || !background || !motivationalMessage) {
    return res.status(400).json({ message: 'Title, summary, background and final message are required' });
  }

  const story = {
    id: stories.length + 1,
    userId: req.user.id,
    title: String(title).trim(),
    authorName: authorName || req.user.name,
    graduationYear: graduationYear || '',
    currentRoleCompany: currentRoleCompany || '',
    profilePhoto: profilePhoto || '',
    shortSummary: shortSummary || '',
    journey: {
      background: background || '',
      turningPoints: turningPoints || '',
      challenges: challenges || '',
      overcomingChallenges: overcomingChallenges || '',
    },
    achievements: {
      internships: internships || '',
      certifications: certifications || '',
      awards: awards || '',
      projects: projects || '',
    },
    skills: {
      technicalSkills: Array.isArray(technicalSkills) ? technicalSkills : [],
      softSkills: Array.isArray(softSkills) ? softSkills : [],
    },
    advice: {
      preparationStrategy: preparationStrategy || '',
      mistakesToAvoid: mistakesToAvoid || '',
      resourcesUsed: resourcesUsed || '',
    },
    motivationalMessage: motivationalMessage || '',
    media: {
      images: Array.isArray(mediaImages) ? mediaImages : [],
      videoLink: videoLink || '',
    },
    categories: Array.isArray(categories) ? categories : [],
    availableForMentorship: availableForMentorship !== false,
    openToContact: openToContact !== false,
    likes: [],
    comments: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  stories.unshift(story);

  req.user.points = (req.user.points || 0) + 10;

  // Notify all users about the new success story
  users.forEach(user => {
    notifications.push({
      id: notifications.length + 1,
      userId: user.id,
      title: 'New Success Story',
      message: `${story.authorName} (alumni) shared their success story: "${story.title}"`,
      read: false,
      createdAt: new Date().toISOString(),
    });
  });

  res.status(201).json({ message: 'Success story posted', story });
});

router.put('/:id', (req, res) => {
  const story = stories.find((item) => item.id === parseInt(req.params.id, 10));
  if (!story) return res.status(404).json({ message: 'Story not found' });
  if (story.userId !== req.user.id) return res.status(403).json({ message: 'Only author can edit this story' });

  const updates = req.body || {};
  Object.assign(story, updates, { updatedAt: new Date().toISOString() });
  res.json({ message: 'Story updated', story });
});

router.delete('/:id', (req, res) => {
  const index = stories.findIndex((item) => item.id === parseInt(req.params.id, 10));
  if (index === -1) return res.status(404).json({ message: 'Story not found' });
  if (stories[index].userId !== req.user.id) return res.status(403).json({ message: 'Only author can delete this story' });
  stories.splice(index, 1);
  res.json({ message: 'Story deleted' });
});

router.post('/:id/like', (req, res) => {
  const story = stories.find((item) => item.id === parseInt(req.params.id, 10));
  if (!story) return res.status(404).json({ message: 'Story not found' });
  const userId = req.user.id;
  if (story.likes.includes(userId)) {
    story.likes = story.likes.filter((id) => id !== userId);
  } else {
    story.likes.push(userId);
  }
  res.json({ likes: story.likes.length, liked: story.likes.includes(userId) });
});

router.post('/:id/comments', (req, res) => {
  const story = stories.find((item) => item.id === parseInt(req.params.id, 10));
  if (!story) return res.status(404).json({ message: 'Story not found' });
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ message: 'Comment text is required' });
  story.comments.push({
    id: Date.now(),
    userId: req.user.id,
    userName: req.user.name || 'User',
    text: text.trim(),
    createdAt: new Date().toISOString(),
  });
  res.status(201).json({ message: 'Comment added', comments: story.comments });
});

module.exports = router;
