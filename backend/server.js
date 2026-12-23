require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');
const { general } = require('./middleware/limits');
const { aiEnabled } = require('./utils/gemini');

const authRoutes = require('./routes/auth');
const questionRoutes = require('./routes/questions');
const sessionRoutes = require('./routes/sessions');
const interviewRoutes = require('./routes/interview');
const progressRoutes = require('./routes/progress');

const app = express();
app.set('trust proxy', 1); // Render sits behind one proxy

// CLIENT_ORIGIN can hold several comma-separated origins
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));
app.use('/api', general);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/features', (req, res) => res.json({ ai: aiEnabled() }));

app.use('/api/auth', authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/progress', progressRoutes);

app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
});
