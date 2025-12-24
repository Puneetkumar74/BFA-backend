const express = require('express');
const dayjs = require('dayjs');
const { auth } = require('../middleware/auth');
const { computeDailyAnalytics } = require('../services/analytics');
const Analytics = require('../models/Analytics');

const router = express.Router();

router.get('/today', auth(), async (req, res) => {
  const date = dayjs().format('YYYY-MM-DD');
  await computeDailyAnalytics(req.user.id, date);
  const row = await Analytics.findOne({ userId: req.user.id, date });
  res.json({ ok: true, date, metrics: row ? row.metrics : {} });
});

router.get('/range', auth(), async (req, res) => {
  const s = dayjs(req.query.start || dayjs().subtract(7, 'day')).format('YYYY-MM-DD');
  const e = dayjs(req.query.end || dayjs()).format('YYYY-MM-DD');
  const items = await Analytics.find({
    userId: req.user.id,
    date: { $gte: s, $lte: e }
  }).sort({ date: 1 });
  res.json({ ok: true, range: { start: s, end: e }, days: items.map(i => ({ date: i.date, metrics: i.metrics })) });
});

module.exports = router;

