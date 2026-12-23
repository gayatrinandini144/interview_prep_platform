const express = require('express');
const User = require('../models/User');
const Session = require('../models/Session');
const requireAuth = require('../middleware/auth');
const { dayKey, effectiveProgress, computeBadges } = require('../utils/progress');

const router = express.Router();

// Streak, daily goal, badges and the last 14 days of activity
router.get('/', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const since = new Date(Date.now() - 15 * 86400000);
    const [recent, completed] = await Promise.all([
      Session.find({ user: req.userId, createdAt: { $gte: since } }).select('createdAt answers'),
      Session.find({ user: req.userId, status: 'completed' }).select('overallScore type')
    ]);

    const counts = {};
    recent.forEach((s) => {
      const k = dayKey(s.createdAt);
      counts[k] = (counts[k] || 0) + (s.answers ? s.answers.length : 0);
    });
    const activity = [];
    for (let i = 13; i >= 0; i--) {
      const k = dayKey(new Date(Date.now() - i * 86400000));
      activity.push({ date: k, count: counts[k] || 0 });
    }

    const p = effectiveProgress(user);
    const badges = computeBadges({
      sessions: completed.length,
      interviews: completed.filter((s) => s.type === 'interview').length,
      bestScore: completed.length ? Math.max(...completed.map((s) => s.overallScore)) : 0,
      totalAnswers: p.totalAnswers,
      longestStreak: p.longestStreak
    });

    res.json({ ...p, badges, activity });
  } catch (err) {
    res.status(500).json({ message: 'Could not load progress.', error: err.message });
  }
});

router.patch('/goal', requireAuth, async (req, res) => {
  try {
    const goal = Math.min(50, Math.max(1, parseInt(req.body.dailyGoal, 10) || 5));
    await User.findByIdAndUpdate(req.userId, { dailyGoal: goal });
    res.json({ dailyGoal: goal });
  } catch (err) {
    res.status(500).json({ message: 'Could not update goal.', error: err.message });
  }
});

module.exports = router;
