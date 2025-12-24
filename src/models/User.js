const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true, index: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  specialization: { type: String, enum: ['Painting', 'Applied Art', 'Sculpture'], default: 'Painting' },
  level: { type: String, enum: ['Beginner', 'Thoda aata', 'Achha'], default: 'Beginner' }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);

