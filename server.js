const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const Journal = require('./models/Journal');
const taskRoutes = require('./routes/taskRoutes');
const { BucketItem, VisionCard } = require('./models/Dream');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Attach browser-specific Guest ID from request headers
app.use('/api', (req, res, next) => {
  const userId = req.headers['x-user-id'];
  if (!userId || typeof userId !== 'string') {
    return res.status(400).json({ message: 'Missing x-user-id header' });
  }
  req.userId = userId.trim();
  next();
});

app.get('/', (req, res) => {
  res.json({ message: 'SweetTask REST API is running' });
});

app.use('/api/tasks', taskRoutes);

// Resolve direct image URL or og:image from Pinterest / webpage links
app.post('/api/resolve-image', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || !/^https?:\/\//i.test(url)) {
      return res.status(400).json({ message: 'Invalid URL' });
    }

    if (/\.(jpe?g|png|webp|gif)(\?.*)?$/i.test(url)) {
      return res.json({ imageUrl: url });
    }

    const response = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
      },
      redirect: 'follow'
    });

    const contentType = response.headers.get('content-type') || '';
    if (contentType.startsWith('image/')) {
      return res.json({ imageUrl: response.url || url });
    }

    const html = await response.text();
    const ogMatch =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);

    if (ogMatch && ogMatch[1]) {
      return res.json({ imageUrl: ogMatch[1] });
    }

    res.status(422).json({ message: 'Could not extract image from that link' });
  } catch (err) {
    res.status(500).json({ message: 'Error resolving image URL' });
  }
});

// Get all saved journal entries for this user
app.get('/api/journals', async (req, res) => {
  try {
    const entries = await Journal.find({ userId: req.userId }).sort({ date: -1 });
    res.json(entries);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching journals' });
  }
});

// Create or update a journal entry by userId + date
app.post('/api/journals', async (req, res) => {
  try {
    const { date, mood, content, savedAt } = req.body;
    const entry = await Journal.findOneAndUpdate(
      { userId: req.userId, date },
      { userId: req.userId, date, mood, content, savedAt },
      { new: true, upsert: true }
    );
    res.json(entry);
  } catch (err) {
    res.status(500).json({ message: 'Error saving journal entry' });
  }
});

// --- BUCKET LIST ROUTES ---
app.get('/api/bucket', async (req, res) => {
  try {
    const items = await BucketItem.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching bucket list' });
  }
});

app.post('/api/bucket', async (req, res) => {
  try {
    const item = await BucketItem.create({ ...req.body, userId: req.userId });
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ message: 'Error creating bucket item' });
  }
});

app.put('/api/bucket/:id', async (req, res) => {
  try {
    const { userId, ...updates } = req.body;
    const updated = await BucketItem.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      updates,
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Error updating bucket item' });
  }
});

app.delete('/api/bucket/:id', async (req, res) => {
  try {
    await BucketItem.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting bucket item' });
  }
});

// --- VISION BOARD ROUTES ---
app.get('/api/vision', async (req, res) => {
  try {
    const cards = await VisionCard.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(cards);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching vision board' });
  }
});

app.post('/api/vision', async (req, res) => {
  try {
    const card = await VisionCard.create({ ...req.body, userId: req.userId });
    res.status(201).json(card);
  } catch (err) {
    res.status(500).json({ message: 'Error creating vision card' });
  }
});

app.put('/api/vision/:id', async (req, res) => {
  try {
    const { userId, ...updates } = req.body;
    const updated = await VisionCard.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      updates,
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Error updating vision card' });
  }
});

app.delete('/api/vision/:id', async (req, res) => {
  try {
    await VisionCard.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting vision card' });
  }
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
  })
  .catch((err) => console.error('MongoDB error:', err.message));