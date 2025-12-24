const mongoose = require('mongoose');

const SubmissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  taskId: { type: mongoose.Schema.Types.ObjectId, required: true },
  date: { type: String, index: true, required: true }, // YYYY-MM-DD
  imagePath: { type: String, required: true },
  aiFeedback: { type: Object } // scores + comments from AI
}, { timestamps: true });

SubmissionSchema.index({ userId: 1, date: 1, taskId: 1 }, { unique: true });

module.exports = mongoose.model('Submission', SubmissionSchema);

