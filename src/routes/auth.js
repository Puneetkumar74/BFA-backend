const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.post('/register', async (req, res) => {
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
    return res.json({ ok: true, user: { id: user._id, username: user.username, role: user.role } });
  } catch (e) {
    return res.status(500).json({ error: 'register_failed', details: e.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ error: 'invalid_credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ error: 'invalid_credentials' });
    const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
    return res.json({ ok: true, token, user: { id: user._id, username: user.username, role: user.role } });
  } catch (e) {
    return res.status(500).json({ error: 'login_failed', details: e.message });
  }
});

router.get('/me', auth(), async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('username role specialization level');
    if (!user) return res.status(404).json({ error: 'not_found' });
    return res.json({ ok: true, user });
  } catch (e) {
    return res.status(500).json({ error: 'me_failed', details: e.message });
  }
});

module.exports = router;
