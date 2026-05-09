const express = require('express');
const { users, stories, communityPosts, notifications } = require('../utils/db');
const router = express.Router();

router.get('/', (req, res) => {
  const leaderboard = users
    .filter((user) => user.role === 'alumni')
    .sort((a, b) => (b.points || 0) - (a.points || 0))
    .slice(0, 3)
    .map((user) => ({ name: user.name, points: user.points || 0 }));

  const successStories = stories.map((story) => ({
    id: story.id,
    title: story.title,
    authorName: story.authorName,
    graduationYear: story.graduationYear,
    currentRoleCompany: story.currentRoleCompany,
    profilePhoto: story.profilePhoto,
    shortSummary: story.shortSummary,
    detailedDescription: story.journey?.background || '',
    achievements: story.achievements,
    categories: story.categories || [],
    availableForMentorship: story.availableForMentorship,
    likes: story.likes?.length || 0,
    commentsCount: story.comments?.length || 0,
    userId: story.userId,
    createdAt: story.createdAt,
  }));

  const feed = communityPosts
    .slice()
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((post) => ({
      id: post.id,
      authorName: post.authorName || post.mentorName,
      authorRole: post.authorRole || 'member',
      title: post.title || post.type || 'Community Post',
      topic: post.topic || post.type || 'Update',
      content: post.content,
      type: post.type,
      createdAt: post.createdAt,
      eventId: post.eventId || null,
      eventDate: post.eventDate || null,
      winners: post.winners || null,
      images: Array.isArray(post.images) ? post.images : [],
      likesCount: (post.likes || []).length,
      commentsCount: (post.comments || []).length,
      likedByCurrentUser: (post.likes || []).includes(req.user.id),
      comments: (post.comments || []).map((comment) => ({
        id: comment.id,
        userId: comment.userId,
        userName: comment.userName,
        text: comment.text,
        createdAt: comment.createdAt,
      })),
    }));

  res.json({ leaderboard, successStories, feed });
});

router.post('/posts', (req, res) => {
  console.log('Community post request:', { userId: req.user?.id, role: req.user?.role, body: req.body });
  const { content, type } = req.body;
  if (!content || !content.trim()) {
    return res.status(400).json({ message: 'Post content is required' });
  }

  const post = {
    id: communityPosts.length + 1,
    authorName: req.user.name,
    authorRole: req.user.role,
    authorId: req.user.id,
    content: content.trim(),
    type: type || 'update',
    createdAt: new Date().toISOString(),
    likes: [],
    comments: [],
  };
  communityPosts.unshift(post);

  // Notify all users about the new post
  users.forEach(user => {
    notifications.push({
      id: notifications.length + 1,
      userId: user.id,
      title: 'New Community Post',
      message: `${req.user.name} (${req.user.role}) shared a new ${post.type}: "${post.content.substring(0, 50)}${post.content.length > 50 ? '...' : ''}"`,
      read: false,
      createdAt: new Date().toISOString(),
    });
  });

  res.status(201).json({ message: 'Community post created', post });
});

router.post('/posts/:id/like', (req, res) => {
  const postId = parseInt(req.params.id, 10);
  const post = communityPosts.find((item) => item.id === postId);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }

  post.likes = post.likes || [];
  const alreadyLiked = post.likes.includes(req.user.id);
  if (alreadyLiked) {
    post.likes = post.likes.filter((userId) => userId !== req.user.id);
  } else {
    post.likes.push(req.user.id);
  }

  res.json({ likesCount: post.likes.length, likedByCurrentUser: !alreadyLiked });
});

router.post('/posts/:id/comments', (req, res) => {
  const postId = parseInt(req.params.id, 10);
  const post = communityPosts.find((item) => item.id === postId);
  if (!post) {
    return res.status(404).json({ message: 'Post not found' });
  }

  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ message: 'Comment text is required' });
  }

  post.comments = post.comments || [];
  const comment = {
    id: post.comments.length + 1,
    userId: req.user.id,
    userName: req.user.name,
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };
  post.comments.push(comment);

  res.status(201).json({ comment });
});

module.exports = router;
