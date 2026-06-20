const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  tag: { type: String, default: 'Personal' },
  startTime: { type: String, default: '' },
  endTime: { type: String, default: '' },
  points: { type: Number, default: 10 },
  completed: { type: Boolean, default: false },
  priority: { type: Number, default: 0 },
  date: { type: String, required: true }
});

module.exports = mongoose.model('Task', taskSchema);