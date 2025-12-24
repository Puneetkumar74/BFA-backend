const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const dayjs = require('dayjs');
const { auth } = require('../middleware/auth');
const DailyTask = require('../models/DailyTask');
const Submission = require('../models/Submission');
const { analyzeDrawingImage } = require('../services/gemini');

const router = express.Router();

const uploadsRoot = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsRoot)) fs.mkdirSync(uploadsRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const date = dayjs().format('YYYY-MM-DD');
    const dir = path.join(uploadsRoot, req.user.id.toString(), date);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `${Date.now()}${ext}`;
    cb(null, name);
  }
});

function fileFilter(req, file, cb) {
  const ok = ['image/png', 'image/jpeg', 'image/jpg'].includes(file.mimetype);
  cb(null, ok);
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/upload', auth(), upload.single('image'), async (req, res) => {
  try {
    const { taskId } = req.body;
    if (!taskId) return res.status(400).json({ error: 'taskId required' });
    const date = dayjs().format('YYYY-MM-DD');
    const dt = await DailyTask.findOne({ userId: req.user.id, date });
    if (!dt) return res.status(404).json({ error: 'no_daily_task' });
    const task = dt.tasks.find(t => t._id.toString() === taskId);
    if (!task) return res.status(404).json({ error: 'task_not_found' });
    if (task.type !== 'drawing') return res.status(400).json({ error: 'not_a_drawing_task' });
    const relPath = path.relative(path.join(__dirname, '..', '..'), req.file.path).replace(/\\/g, '/');
    const imageUrl = `/uploads/${req.user.id}/${date}/${path.basename(req.file.path)}`;
    const feedback = await analyzeDrawingImage(req.file.path, task.prompt);
    const existing = await Submission.findOne({ userId: req.user.id, taskId: task._id, date });
    if (existing) {
      const oldAbs = path.join(__dirname, '..', '..', existing.imagePath.replace(/^\//, ''));
      try { if (fs.existsSync(oldAbs)) fs.unlinkSync(oldAbs); } catch {}
      existing.imagePath = imageUrl;
      existing.aiFeedback = feedback;
      await existing.save();
    } else {
      await Submission.create({
        userId: req.user.id,
        taskId: task._id,
        date,
        imagePath: imageUrl,
        aiFeedback: feedback
      });
    }
    task.status = 'submitted';
    await dt.save();
    res.json({ ok: true, imageUrl, feedback });
  } catch (e) {
    res.status(500).json({ error: 'upload_failed', details: e.message });
  }
});

router.get('/day/:date', auth(), async (req, res) => {
  const date = req.params.date;
  const subs = await Submission.find({ userId: req.user.id, date }).sort({ createdAt: 1 });
  res.json({ ok: true, submissions: subs });
});

router.delete('/:taskId', auth(), async (req, res) => {
  try {
    const date = dayjs().format('YYYY-MM-DD');
    const sub = await Submission.findOne({ userId: req.user.id, taskId: req.params.taskId, date });
    if (!sub) return res.status(404).json({ error: 'not_found' });
    const absPath = path.join(__dirname, '..', '..', sub.imagePath.replace(/^\//, ''));
    try { if (fs.existsSync(absPath)) fs.unlinkSync(absPath); } catch {}
    await Submission.deleteOne({ _id: sub._id });
    const dt = await DailyTask.findOne({ userId: req.user.id, date });
    if (dt) {
      const task = dt.tasks.find(t => t._id.toString() === req.params.taskId);
      if (task) {
        task.status = 'pending';
        await dt.save();
      }
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'delete_failed', details: e.message });
  }
});

module.exports = router;
