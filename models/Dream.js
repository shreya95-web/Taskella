const mongoose = require('mongoose');

const bucketItemSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      default: 'Places to visit'
    },
    targetNote: { type: String, default: '' },
    completed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const visionCardSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    cardType: {
      type: String,
      enum: ['photo', 'quote'],
      default: 'photo'
    },
    imageUrl: { type: String, default: '' },
    caption: { type: String, default: '' },
    quoteText: { type: String, default: '' },
    accentColor: { type: String, default: '#fce7f3' },
    aspectRatio: { type: String, default: 'landscape' },
    cropX: { type: Number, default: 50 },
    cropY: { type: Number, default: 50 },
    zoom: { type: Number, default: 1 }
  },
  { timestamps: true }
);

const BucketItem = mongoose.model('BucketItem', bucketItemSchema);
const VisionCard = mongoose.model('VisionCard', visionCardSchema);

module.exports = { BucketItem, VisionCard };