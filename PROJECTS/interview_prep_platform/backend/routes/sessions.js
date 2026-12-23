const express = require('express');
const Session = require('../models/Session');
const Question = require('../models/Question');
const requireAuth = require('../middleware/auth');
const { aiLimit } = require('../middleware/limits');
const { evaluateAnswer: ruleEvaluate } = require('../utils/evaluate');
const { evaluateWithLLM } = require('../utils/llmEvaluate');
const { summarizeSession } = require('../utils/sessionStats');
const { recordPractice } = require('../utils/progress');

const router = express.Router();

// Start a new practice / mock session
router.post('/', requireAuth, async (req, res) => {
  try {
    const { role, technology, experience, mode } = req.body;
    const session = await Session.create({
      user: req.userId,
      role,
      technology,
      experience,
      mode: mode === 'mock' ? 'mock' : 'practice'
    });
    res.status(201).json({ session });
  } catch (err) {
    res.status(500).json({ message: 'Could not start session.', error: err.message });
  }
});

// Submit an answer -> evaluated server-side (AI first, rule-based fallback)
router.post('/:sessionId/answer', requireAuth, aiLimit, async (req, res) => {
  try {
    const { questionId, userAnswer, timeTakenSeconds } = req.body;
    const session = await Session.findOne({ _id: req.params.sessionId, user: req.userId });
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    if (session.status === 'completed') {
      return res.status(400).json({ message: 'This session is already finished.' });
    }

    const question = await Question.findById(questionId);
    if (!question) return res.status(404).json({ message: 'Question not found.' });

    const result = await evaluateWithLLM(question, userAnswer, ruleEvaluate);

    session.answers.push({
      question: question._id,
      questionText: question.text,
      category: question.category,
      topic: question.topic,
      userAnswer,
      timeTakenSeconds,
      score: result.score,
      feedback: result.feedback,
      suggestions: result.suggestions,
      matchedKeywords: result.matchedKeywords,
      missedKeywords: result.missedKeywords
    });
    await session.save();
    await recordPractice(req.userId);

    res.json({
      score: result.score,
      feedback: result.feedback,
      suggestions: result.suggestions,
      matchedKeywords: result.matchedKeywords,
      missedKeywords: result.missedKeywords,
      followUps: question.followUps || [],
      modelAnswer: question.idealAnswerNotes || '',
      correctOptionIndex: question.category === 'mcq' ? question.correctOptionIndex : undefined
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not evaluate answer.', error: err.message });
  }
});

// Complete a session -> compute aggregate scores + weak topics
router.post('/:sessionId/complete', requireAuth, async (req, res) => {
  try {
    const session = await Session.findOne({ _id: req.params.sessionId, user: req.userId });
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    if (session.status === 'completed') return res.json({ session });

    const stats = summarizeSession(session);
    session.overallScore = stats.overallScore;
    session.categoryScores = stats.categoryScores;
    session.weakTopics = stats.weakTopics;
    session.status = 'completed';
    session.completedAt = new Date();
    await session.save();

    res.json({ session });
  } catch (err) {
    res.status(500).json({ message: 'Could not complete session.', error: err.message });
  }
});

// Performance dashboard aggregates (declared before '/:sessionId' so it is not shadowed)
router.get('/stats/dashboard', requireAuth, async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.userId, status: 'completed' }).sort({ completedAt: 1 });

    const trend = sessions.map((s) => ({ date: s.completedAt, overallScore: s.overallScore, mode: s.mode, type: s.type }));

    const allWeak = {};
    sessions.forEach((s) => {
      (s.weakTopics || []).forEach((wt) => {
        if (!allWeak[wt.topic]) allWeak[wt.topic] = [];
        allWeak[wt.topic].push(wt.avgScore);
      });
    });
    const weakTopics = Object.entries(allWeak)
      .map(([topic, scores]) => ({
        topic,
        avgScore: Math.round(scores.reduce((s, v) => s + v, 0) / scores.length)
      }))
      .sort((a, b) => a.avgScore - b.avgScore)
      .slice(0, 6);

    const categoryTotals = { technical: [], hr: [], coding: [], mcq: [] };
    sessions.forEach((s) => {
      Object.entries(s.categoryScores || {}).forEach(([cat, val]) => {
        if (categoryTotals[cat] && val) categoryTotals[cat].push(val);
      });
    });
    const avg = (arr) => (arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : 0);
    const categoryAverages = Object.fromEntries(Object.entries(categoryTotals).map(([k, v]) => [k, avg(v)]));

    res.json({
      totalSessions: sessions.length,
      trend,
      weakTopics,
      categoryAverages,
      bestScore: sessions.length ? Math.max(...sessions.map((s) => s.overallScore)) : 0,
      latestScore: sessions.length ? sessions[sessions.length - 1].overallScore : 0
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not compute dashboard stats.', error: err.message });
  }
});

// Interview history - list of past sessions
router.get('/', requireAuth, async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.userId }).sort({ createdAt: -1 }).limit(100);
    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch history.', error: err.message });
  }
});

// Get one session (results page)
router.get('/:sessionId', requireAuth, async (req, res) => {
  try {
    const session = await Session.findOne({ _id: req.params.sessionId, user: req.userId });
    if (!session) return res.status(404).json({ message: 'Session not found.' });
    res.json({ session });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch session.', error: err.message });
  }
});

module.exports = router;
