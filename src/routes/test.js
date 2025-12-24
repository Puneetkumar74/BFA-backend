const express = require('express');
const dayjs = require('dayjs');
const { auth } = require('../middleware/auth');
const Test = require('../models/Test');
const { generateDrawingPrompts } = require('../services/gemini');

const router = express.Router();

router.post('/start', auth(), async (req, res) => {
  const active = await Test.findOne({ userId: req.user.id, active: true });
  if (active) return res.status(400).json({ error: 'test_already_active', endsAt: active.endsAt });
  const now = new Date();
  const endsAt = dayjs(now).add(3, 'hour').toDate();
  const date = dayjs().format('YYYY-MM-DD');
  const prompts = await generateDrawingPrompts(1);
  const prompt = prompts[0] || 'Object/Still life with clear light-shadow and volume. Balanced space.';
  const test = await Test.create({ userId: req.user.id, date, startedAt: now, endsAt, active: true, prompt });
  res.json({ ok: true, test });
});

router.get('/status', auth(), async (req, res) => {
  const active = await Test.findOne({ userId: req.user.id, active: true });
  if (!active) return res.json({ ok: true, active: false });
  const remainingMs = Math.max(0, dayjs(active.endsAt).diff(dayjs(), 'millisecond'));
  if (remainingMs === 0) {
    active.active = false;
    await active.save();
    return res.json({ ok: true, active: false });
  }
  res.json({ ok: true, active: true, endsAt: active.endsAt, remainingMs, prompt: active.prompt });
});

module.exports = router;
