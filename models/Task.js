const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true
    },
    category: {
      type: String,
      enum: ['Personal', 'Study', 'Self-Care', 'Shopping'],
      default: 'Personal'
    },
    dueDate: {
      type: String,
      default: () => new Date().toISOString().split('T')[0]
    },
    time: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    },
    subtasks: [
      {
        text: { type: String, required: true, trim: true },
        done: { type: Boolean, default: false }
      }
    ],
    completed: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);