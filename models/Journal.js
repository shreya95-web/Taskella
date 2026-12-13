const mongoose = require('mongoose');

const journalSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      unique: true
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

module.exports = mongoose.model('Journal', journalSchema);