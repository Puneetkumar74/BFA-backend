const express = require('express');
const dayjs = require('dayjs');
const { auth } = require('../middleware/auth');
const InterviewQuestion = require('../models/InterviewQuestion');
const { generateInterviewQuestions, suggestInterviewAnswer, evaluateInterviewAnswer } = require('../services/gemini');

const router = express.Router();

router.get('/today', auth(), async (req, res) => {
  const date = dayjs().format('YYYY-MM-DD');
  let existing = await InterviewQuestion.find({ userId: req.user.id, date });
  if (existing.length === 0) {
    const qs = await generateInterviewQuestions(5);
    for (const q of qs) {
      try {
        await InterviewQuestion.create({ userId: req.user.id, date, question: q });
      } catch {}
    }
    existing = await InterviewQuestion.find({ userId: req.user.id, date });
  }
  const items = await InterviewQuestion.find({ userId: req.user.id, date }).sort({ createdAt: 1 });
  res.json({ ok: true, date, questions: items });
});

router.post('/:id/suggest', auth(), async (req, res) => {
  const item = await InterviewQuestion.findOne({ _id: req.params.id, userId: req.user.id });
  if (!item) return res.status(404).json({ error: 'not_found' });
  const suggestion = await suggestInterviewAnswer(item.question, { username: req.user.username });
  item.aiSuggestion = suggestion;
  await item.save();
  res.json({ ok: true, suggestion });
});

router.post('/:id/answer', auth(), async (req, res) => {
  const item = await InterviewQuestion.findOne({ _id: req.params.id, userId: req.user.id });
  if (!item) return res.status(404).json({ error: 'not_found' });
  const { answer } = req.body;
  if (!answer) return res.status(400).json({ error: 'answer_required' });
  item.userAnswer = answer;
  const feedback = await evaluateInterviewAnswer(item.question, answer);
  item.aiFeedback = feedback;
  await item.save();
  res.json({ ok: true, feedback });
});

module.exports = router;
