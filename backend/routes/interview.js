/**
 * Conversational AI mock interview.
 * Flow per round: interviewer asks -> candidate answers (scored) -> interviewer reacts and asks a
 * follow-up -> candidate answers -> next round. Works without an AI key using the question bank's
 * stored follow-ups; with a key, follow-ups and the final report are written by Gemini.
 */
const express = require('express');
const Session = require('../models/Session');
const Question = require('../models/Question');
const User = require('../models/User');
const requireAuth = require('../middleware/auth');
const { aiLimit } = require('../middleware/limits');
const { evaluateAnswer: ruleEvaluate } = require('../utils/evaluate');
const { evaluateWithLLM } = require('../utils/llmEvaluate');
const { generateFollowUp, generateReport } = require('../utils/aiTools');
const { aiEnabled } = require('../utils/gemini');
const { summarizeSession, ruleReport } = require('../utils/sessionStats');
const { recordPractice } = require('../utils/progress');

const router = express.Router();

const sample = (match, size) => Question.aggregate([{ $match: match }, { $sample: { size } }]);

async function pickQuestions(technology, experience) {
  const intro = await sample({ category: 'hr', topic: 'Introduction' }, 1);
  const wrapUp = await sample({ category: 'hr', topic: 'Behavioral' }, 1);

  const mid = { category: { $in: ['technical', 'coding'] } };
  let middle = await sample({ ...mid, technology, experience }, 2);
  if (middle.length < 2) middle = await sample({ ...mid, technology }, 2);
  if (middle.length < 2) middle = await sample(mid, 2);

  const all = [...intro, ...middle, ...wrapUp];
  const seen = new Set();
  return all.filter((q) => (seen.has(String(q._id)) ? false : seen.add(String(q._id))));
}

function view(session) {
  const iv = session.interview || {};
  return {
    id: session._id,
    status: session.status,
    role: session.role,
    technology: session.technology,
    experience: session.experience,
    round: iv.round || 0,
    total: (iv.questionIds || []).length,
    stage: iv.stage || 'main',
    turns: session.turns
  };
}

async function finishInterview(session) {
  const stats = summarizeSession(session);
  session.overallScore = stats.overallScore;
  session.categoryScores = stats.categoryScores;
  session.weakTopics = stats.weakTopics;

  let report = null;
  if (aiEnabled()) {
    try {
      report = await generateReport(session, stats);
    } catch (err) {
      console.error('AI report failed, using rule-based report:', err.message);
    }
  }
  session.report = report || ruleReport(session);
  session.status = 'completed';
  session.completedAt = new Date();
}

async function buildFollowUp(question, answer, result) {
  if (aiEnabled()) {
    try {
      const ai = await generateFollowUp(question, answer, result.score);
      if (ai) return ai;
    } catch (err) {
      console.error('AI follow-up failed, using stored follow-up:', err.message);
    }
  }
  const reaction =
    result.score >= 75 ? 'Good answer.' : result.score >= 45 ? 'Okay, thanks for that.' : "Alright, let's dig into that a little.";
  const followUp =
    (question.followUps || [])[0] || 'Can you give a concrete example of this from a project you have worked on?';
  return { reaction, followUp };
}

// Start a new AI interview
router.post('/start', requireAuth, aiLimit, async (req, res) => {
  try {
    const role = String(req.body.role || 'Software Developer').slice(0, 60);
    const technology = String(req.body.technology || 'MERN').slice(0, 60);
    const experience = String(req.body.experience || 'Fresher').slice(0, 30);

    const questions = await pickQuestions(technology, experience);
    if (questions.length < 2) {
      return res.status(400).json({ message: 'Not enough questions available. Seed the database first.' });
    }

    const user = await User.findById(req.userId);
    const first = (user?.name || 'there').split(' ')[0];

    const session = await Session.create({
      user: req.userId,
      role,
      technology,
      experience,
      mode: 'mock',
      type: 'interview',
      interview: { questionIds: questions.map((q) => q._id), round: 0, stage: 'main', followUp: '' },
      turns: [
        {
          role: 'interviewer',
          kind: 'intro',
          text: `Hi ${first}, I'm your interviewer today for the ${role} (${technology}) role. We'll go through ${questions.length} questions and I'll ask a follow-up on each. Take your time. Let's begin.`
        },
        { role: 'interviewer', kind: 'question', text: questions[0].text, topic: questions[0].topic }
      ]
    });

    res.status(201).json({ interview: view(session) });
  } catch (err) {
    res.status(500).json({ message: 'Could not start the interview.', error: err.message });
  }
});

// Candidate sends an answer
router.post('/:id/reply', requireAuth, aiLimit, async (req, res) => {
  try {
    const answer = String(req.body.answer || '').trim().slice(0, 4000);
    if (!answer) return res.status(400).json({ message: 'Please type or say your answer first.' });

    const session = await Session.findOne({ _id: req.params.id, user: req.userId, type: 'interview' });
    if (!session) return res.status(404).json({ message: 'Interview not found.' });
    if (session.status === 'completed') return res.status(400).json({ message: 'This interview is finished.' });

    const st = session.interview;
    const question = await Question.findById(st.questionIds[st.round]);
    if (!question) return res.status(500).json({ message: 'Question missing for this round.' });

    let done = false;

    if (st.stage === 'main') {
      const result = await evaluateWithLLM(question, answer, ruleEvaluate);
      session.answers.push({
        question: question._id,
        questionText: question.text,
        category: question.category,
        topic: question.topic,
        userAnswer: answer,
        score: result.score,
        feedback: result.feedback,
        suggestions: result.suggestions,
        matchedKeywords: result.matchedKeywords,
        missedKeywords: result.missedKeywords
      });
      session.turns.push({
        role: 'candidate',
        kind: 'answer',
        text: answer,
        score: result.score,
        topic: question.topic,
        feedback: result.feedback
      });

      const fu = await buildFollowUp(question, answer, result);
      session.turns.push({ role: 'interviewer', kind: 'followup', text: `${fu.reaction} ${fu.followUp}`.trim() });
      st.stage = 'followup';
      st.followUp = fu.followUp;
      await recordPractice(req.userId);
    } else {
      session.turns.push({ role: 'candidate', kind: 'followup-answer', text: answer, topic: question.topic });
      st.round += 1;
      st.stage = 'main';
      st.followUp = '';

      if (st.round >= st.questionIds.length) {
        session.turns.push({
          role: 'interviewer',
          kind: 'closing',
          text: "That's the end of our interview. Thank you! Your report is ready."
        });
        done = true;
      } else {
        const next = await Question.findById(st.questionIds[st.round]);
        session.turns.push({
          role: 'interviewer',
          kind: 'question',
          text: `Thanks. Next question: ${next.text}`,
          topic: next.topic
        });
      }
    }

    session.markModified('interview');
    if (done) await finishInterview(session);
    await session.save();

    res.json({ interview: view(session), done });
  } catch (err) {
    res.status(500).json({ message: 'Could not process your answer.', error: err.message });
  }
});

// End early (keeps whatever has been answered so far)
router.post('/:id/end', requireAuth, async (req, res) => {
  try {
    const session = await Session.findOne({ _id: req.params.id, user: req.userId, type: 'interview' });
    if (!session) return res.status(404).json({ message: 'Interview not found.' });
    if (session.status === 'completed') return res.json({ done: true });
    if (!session.answers.length) {
      return res.status(400).json({ message: 'Answer at least one question before ending the interview.' });
    }
    session.turns.push({ role: 'interviewer', kind: 'closing', text: "We'll stop here. Thanks for your time. Your report is ready." });
    await finishInterview(session);
    await session.save();
    res.json({ done: true });
  } catch (err) {
    res.status(500).json({ message: 'Could not end the interview.', error: err.message });
  }
});

// Resume an interview in progress
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const session = await Session.findOne({ _id: req.params.id, user: req.userId, type: 'interview' });
    if (!session) return res.status(404).json({ message: 'Interview not found.' });
    res.json({ interview: view(session) });
  } catch (err) {
    res.status(500).json({ message: 'Could not load the interview.', error: err.message });
  }
});

module.exports = router;
