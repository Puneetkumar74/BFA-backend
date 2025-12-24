const dayjs = require('dayjs');
const DailyTask = require('../models/DailyTask');
const Submission = require('../models/Submission');
const InterviewQuestion = require('../models/InterviewQuestion');
const Analytics = require('../models/Analytics');
const User = require('../models/User');

async function computeDailyAnalyticsForAllUsers() {
  const users = await User.find({});
  const today = dayjs().format('YYYY-MM-DD');
  for (const u of users) {
    await computeDailyAnalytics(u._id, today);
  }
}

async function computeDailyAnalytics(userId, date) {
  const tasks = await DailyTask.findOne({ userId, date });
  const subs = await Submission.find({ userId, date });
  const iq = await InterviewQuestion.find({ userId, date });

  let drawingsUploaded = subs.length;
  let interviewAnswers = iq.filter(q => !!q.userAnswer).length;
  let scores = subs.map(s => s.aiFeedback).filter(Boolean);

  const avg = (arr, key) => arr.length ? arr.reduce((a, b) => a + (b[key] || 0), 0) / arr.length : 0;
  const avgObservation = avg(scores, 'observation');
  const avgProportion = avg(scores, 'proportion');
  const avgComposition = avg(scores, 'composition');
  const avgLightShadow = avg(scores, 'lightShadow');

  const yesterday = dayjs(date).subtract(1, 'day').format('YYYY-MM-DD');
  const yData = await Analytics.findOne({ userId, date: yesterday });
  const fullComplianceToday = (tasks && tasks.tasks.length > 0) ? (subs.length >= Math.min(2, tasks.tasks.length)) : false;
  const streakDays = fullComplianceToday ? ((yData && yData.metrics.streakDays) || 0) + 1 : 0;

  const metrics = {
    drawingsUploaded,
    interviewAnswers,
    avgObservation,
    avgProportion,
    avgComposition,
    avgLightShadow,
    streakDays,
    notes: fullComplianceToday ? 'Great consistency. Keep the streak.' : 'Complete both uploads and interview practice to build momentum.'
  };

  await Analytics.findOneAndUpdate(
    { userId, date },
    { $set: { metrics } },
    { upsert: true, new: true }
  );
}

module.exports = {
  computeDailyAnalyticsForAllUsers,
  computeDailyAnalytics
};

