const mongoose = require('mongoose');

const TaskItemSchema = new mongoose.Schema({
  type: { type: String, enum: ['drawing', 'interview'], required: true },
  prompt: { type: String, required: true },
  status: { type: String, enum: ['pending', 'submitted'], default: 'pending' }
}, { timestamps: true, _id: true });

const DailyTaskSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true },
  date: { type: String, index: true, required: true }, // YYYY-MM-DD
  stage: { type: String, enum: ['drawing', 'interview'], required: true },
  tasks: [TaskItemSchema]
}, { timestamps: true });

DailyTaskSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyTask', DailyTaskSchema);

