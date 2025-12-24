const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const mongoose = require('mongoose');
const cron = require('node-cron');
const { computeDailyAnalyticsForAllUsers } = require('./services/analytics');
const { ensureAdminFromEnv } = require('./services/seed');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 4000;
const MONGODB_URL = process.env.MONGODB_URL || '';

app.use(cors({
  origin: '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const uploadsDir = path.join(__dirname, '..', 'uploads');
app.use('/uploads', express.static(uploadsDir));

// DB
if (MONGODB_URL) {
  const dbName = process.env.MONGODB_DB_NAME || undefined
  mongoose.connect(MONGODB_URL, { serverSelectionTimeoutMS: 8000, dbName })
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error('MongoDB connection error', err));
} else {
  console.error('MONGODB_URL not set in environment');
}

mongoose.connection.on('connected', async () => {
  try {
    await ensureAdminFromEnv();
  } catch (e) {
    console.error('Admin seed failed', e);
  }
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/submissions', require('./routes/submissions'));
app.use('/api/interview', require('./routes/interview'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/test', require('./routes/test'));

// Health
app.get('/api/health', async (req, res) => {
  const mongoState = mongoose.connection.readyState;
  const dbConnected = mongoState === 1;
  const mongoUriPresent = !!process.env.MONGODB_URL;
  let pingOk = false
  try {
    if (dbConnected && mongoose.connection.db) {
      const r = await mongoose.connection.db.admin().command({ ping: 1 })
      pingOk = r && r.ok === 1
    }
  } catch {}
  res.json({ ok: true, time: new Date().toISOString(), dbConnected, mongoState, mongoUriPresent, pingOk, dbName: process.env.MONGODB_DB_NAME || null });
});

// Cron: compute analytics daily at 02:00 IST (~20:30 UTC previous day)
cron.schedule('0 2 * * *', async () => {
  try {
    await computeDailyAnalyticsForAllUsers();
    console.log('Daily analytics computed');
  } catch (e) {
    console.error('Analytics job failed', e);
  }
}, { timezone: 'Asia/Kolkata' });

const fs = require('fs');
const frontendRoot = path.join(__dirname, '..', '..', 'frontend');
const distDir = path.join(frontendRoot, 'dist');
const distIndex = path.join(distDir, 'index.html');
const hasBuild = fs.existsSync(distIndex);
if (hasBuild) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    return res.sendFile(distIndex);
  });
} else {
  app.get('/', (req, res) => {
    res.status(503).send('Frontend not built. Run "npm run dev" in frontend for development, or "npm run build" then reload.');
  });
}

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
