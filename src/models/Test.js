const mongoose = require('mongoose');

const TestSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  date: { type: String, index: true, required: true },
  startedAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  active: { type: Boolean, default: true },
  prompt: { type: String }
}, { timestamps: true });

TestSchema.index({ userId: 1, active: 1 });

module.exports = mongoose.model('Test', TestSchema);
