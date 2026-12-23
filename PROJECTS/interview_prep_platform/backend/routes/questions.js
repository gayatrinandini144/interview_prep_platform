const express = require('express');
const Question = require('../models/Question');
const requireAuth = require('../middleware/auth');
const { aiLimit } = require('../middleware/limits');
const { aiEnabled } = require('../utils/gemini');
const { generateQuestions } = require('../utils/aiTools');

const router = express.Router();

const PER_CATEGORY = { technical: 3, hr: 2, coding: 2, mcq: 3 };
const TECH_CATEGORIES = ['technical', 'coding', 'mcq'];

const sample = (match, size) => Question.aggregate([{ $match: match }, { $sample: { size } }]);

// Never leak MCQ answers or model answers while practising
const safe = (q) => ({
  _id: q._id,
  category: q.category,
  topic: q.topic,
  difficulty: q.difficulty,
  text: q.text,
  options: q.options
});

async function fetchTechQuestions(base) {
  const results = await Promise.all(
    TECH_CATEGORIES.map((category) => sample({ ...base, category }, PER_CATEGORY[category]))
  );
  return results.flat();
}

// GET /api/questions/generate?technology=MERN&experience=Fresher[&topics=React,Node.js]
// With `topics`, questions are drawn only from those topics (weak-topic drill).
router.get('/generate', requireAuth, async (req, res) => {
  try {
    const { technology = 'MERN', experience = 'Fresher' } = req.query;
    const topics = String(req.query.topics || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    if (topics.length) {
      const focused = await sample({ topic: { $in: topics }, category: { $in: TECH_CATEGORIES } }, 8);
      if (focused.length) return res.json({ questions: focused.map(safe) });
    }

    let techQuestions = await fetchTechQuestions({ technology, experience });
    if (!techQuestions.length) techQuestions = await fetchTechQuestions({ technology });
    if (!techQuestions.length) techQuestions = await sample({ category: { $in: TECH_CATEGORIES } }, 8);

    const hrQuestions = await sample({ category: 'hr' }, PER_CATEGORY.hr);
    let questions = [...techQuestions, ...hrQuestions];
    if (questions.length === 0) questions = await Question.aggregate([{ $sample: { size: 10 } }]);

    res.json({ questions: questions.map(safe) });
  } catch (err) {
    res.status(500).json({ message: 'Could not generate questions.', error: err.message });
  }
});

// GET /api/questions/learn?technology=MERN&category=technical
// Study mode: returns questions together with model answers.
router.get('/learn', requireAuth, async (req, res) => {
  try {
    const { technology, category } = req.query;
    const match = {};
    if (category && ['technical', 'hr', 'coding', 'mcq'].includes(category)) match.category = category;
    if (technology && technology !== 'all') {
      // HR questions are shared by every stack
      match.$or = [{ technology }, { category: 'hr' }];
    }
    const questions = await Question.find(match)
      .sort({ category: 1, topic: 1, difficulty: 1 })
      .limit(150)
      .select('category topic difficulty technology text options correctOptionIndex keywords idealAnswerNotes source');
    res.json({ questions });
  } catch (err) {
    res.status(500).json({ message: 'Could not load study questions.', error: err.message });
  }
});

// POST /api/questions/ai  { role, technology, experience, topic?, count? }
// Asks Gemini for fresh questions and stores them so they can be scored normally.
router.post('/ai', requireAuth, aiLimit, async (req, res) => {
  try {
    if (!aiEnabled()) {
      return res.status(503).json({ message: 'AI questions are not enabled on this server.' });
    }
    const role = String(req.body.role || 'Software Developer').slice(0, 60);
    const technology = String(req.body.technology || 'MERN').slice(0, 60);
    const experience = String(req.body.experience || 'Fresher').slice(0, 30);
    const topic = String(req.body.topic || '').slice(0, 60);
    const count = Math.min(5, Math.max(1, parseInt(req.body.count, 10) || 3));

    const generated = await generateQuestions({ role, technology, experience, topic, count });
    if (!generated.length) {
      return res.status(502).json({ message: 'The AI could not produce usable questions. Try again.' });
    }
    const saved = await Question.insertMany(
      generated.map((q) => ({ ...q, role, technology, experience, source: 'ai' }))
    );
    res.json({ questions: saved.map(safe) });
  } catch (err) {
    console.error('AI question generation failed:', err.message);
    res.status(502).json({ message: 'Could not generate AI questions right now.' });
  }
});

module.exports = router;
