const express = require('express');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const Analytics = require('../models/Analytics');

const router = express.Router();

router.get('/users', auth('admin'), async (req, res) => {
  const users = await User.find({}, { passwordHash: 0 }).sort({ createdAt: -1 });
  res.json({ ok: true, users });
});

router.post('/create-user', auth('admin'), async (req, res) => {
  try {
    const { username, password, role, specialization, level } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'username and password required' });
    const existing = await User.findOne({ username });
    if (existing) return res.status(400).json({ error: 'username already exists' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      passwordHash,
      role: role || 'student',
      specialization: specialization || 'Painting',
      level: level || 'Beginner'
    });
    res.json({ ok: true, user: { id: user._id, username: user.username, role: user.role } });
  } catch (e) {
    res.status(500).json({ error: 'create_user_failed', details: e.message });
  }
});

router.get('/analytics/:userId', auth('admin'), async (req, res) => {
  const { userId } = req.params;
  const data = await Analytics.find({ userId }).sort({ date: -1 }).limit(30);
  res.json({ ok: true, data });
});

// Config: update MongoDB connection at runtime (admin only)
router.post('/config/mongo', auth('admin'), async (req, res) => {
  try {
    const { url, dbName } = req.body;
    if (!url) return res.status(400).json({ error: 'url_required' });
    await mongoose.disconnect();
    await mongoose.connect(url, { serverSelectionTimeoutMS: 8000, dbName });
    process.env.MONGODB_URL = url;
    if (dbName) process.env.MONGODB_DB_NAME = dbName;
    return res.json({ ok: true, dbName: dbName || null });
  } catch (e) {
    return res.status(500).json({ error: 'mongo_reconnect_failed', details: e.message });
  }
});

module.exports = router;
