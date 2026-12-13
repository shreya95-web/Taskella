const mongoose = require('mongoose');

const journalSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true
    },
    date: {
      type: String,
      required: true
    },
    mood: {
      type: String,
      default: 'Productive'
    },
    content: {
      type: String,
      default: ''
    },
    savedAt: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

journalSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Journal', journalSchema);