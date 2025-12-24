const express = require('express');
const dayjs = require('dayjs');
const { auth } = require('../middleware/auth');
const DailyTask = require('../models/DailyTask');
const { generateDrawingPrompts, generateInterviewQuestions } = require('../services/gemini');

const router = express.Router();

function getStageForDate(dateStr) {
  if ((process.env.FORCE_DRAWING || '').toLowerCase() === 'true') return 'drawing';
  const cutoff = process.env.DRAWING_END_DATE || '2026-04-30';
  const d = dayjs(dateStr);
  const c = dayjs(cutoff);
  return d.isAfter(c) ? 'interview' : 'drawing';
}

router.get('/today', auth(), async (req, res) => {
  const date = dayjs().format('YYYY-MM-DD');
  const stage = getStageForDate(date);
  let dt = await DailyTask.findOne({ userId: req.user.id, date });
  if (!dt) {
    if (stage === 'drawing') {
      const prompts = await generateDrawingPrompts(2);
      dt = await DailyTask.create({
        userId: req.user.id,
        date,
        stage,
        tasks: prompts.map(p => ({ type: 'drawing', prompt: p }))
      });
    } else {
      const qs = await generateInterviewQuestions(5);
      dt = await DailyTask.create({
        userId: req.user.id,
        date,
        stage,
        tasks: qs.map(q => ({ type: 'interview', prompt: q }))
      });
    }
  } else {
    if (dt.stage !== stage) {
      if (stage === 'drawing') {
        const prompts = await generateDrawingPrompts(2);
        dt.stage = 'drawing';
        dt.tasks = prompts.map(p => ({ type: 'drawing', prompt: p }));
        await dt.save();
      } else {
        const qs = await generateInterviewQuestions(5);
        dt.stage = 'interview';
        dt.tasks = qs.map(q => ({ type: 'interview', prompt: q }));
        await dt.save();
      }
    } else {
      if (stage === 'drawing') {
        const allDrawing = (dt.tasks || []).every(t => t.type === 'drawing');
        if (!allDrawing) {
          const prompts = await generateDrawingPrompts(2);
          dt.tasks = prompts.map(p => ({ type: 'drawing', prompt: p }));
          await dt.save();
        }
      } else {
        const allInterview = (dt.tasks || []).every(t => t.type === 'interview');
        if (!allInterview) {
          const qs = await generateInterviewQuestions(5);
          dt.tasks = qs.map(q => ({ type: 'interview', prompt: q }));
          await dt.save();
        }
      }
    }
  }
  res.json({ ok: true, date, stage, tasks: dt.tasks });
});

router.get('/status', auth(), async (req, res) => {
  const { start, end } = req.query;
  const s = dayjs(start || dayjs().subtract(7, 'day')).format('YYYY-MM-DD');
  const e = dayjs(end || dayjs()).format('YYYY-MM-DD');
  const tasks = await DailyTask.find({
    userId: req.user.id,
    date: { $gte: s, $lte: e }
  }).sort({ date: 1 });
  res.json({ ok: true, range: { start: s, end: e }, days: tasks.map(t => ({
    date: t.date,
    stage: t.stage,
    total: t.tasks.length,
    submitted: t.tasks.filter(x => x.status === 'submitted').length
  })) });
});

module.exports = router;
