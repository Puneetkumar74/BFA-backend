const mongoose = require('mongoose');

const InterviewQuestionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  date: { type: String, index: true, required: true }, // YYYY-MM-DD
  question: { type: String, required: true },
  aiSuggestion: { type: String },
  userAnswer: { type: String },
  aiFeedback: { type: Object }
}, { timestamps: true });

InterviewQuestionSchema.index({ userId: 1, date: 1, question: 1 }, { unique: true });

module.exports = mongoose.model('InterviewQuestion', InterviewQuestionSchema);

