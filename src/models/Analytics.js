const mongoose = require('mongoose');

const AnalyticsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  date: { type: String, index: true, required: true }, // YYYY-MM-DD
  metrics: {
    drawingsUploaded: { type: Number, default: 0 },
    interviewAnswers: { type: Number, default: 0 },
    avgObservation: { type: Number, default: 0 },
    avgProportion: { type: Number, default: 0 },
    avgComposition: { type: Number, default: 0 },
    avgLightShadow: { type: Number, default: 0 },
    streakDays: { type: Number, default: 0 },
    notes: { type: String }
  }
}, { timestamps: true });

AnalyticsSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Analytics', AnalyticsSchema);

