/**
 * Runs without MongoDB: models are replaced by small in-memory fakes.
 *   npm test
 */
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const http = require('http');

process.env.JWT_SECRET = 'test-secret';
delete process.env.GEMINI_API_KEY;

// ---------- in-memory fakes ----------
const bank = require('../seed/questions').map((q, i) => ({ ...q, _id: `q${i}` }));
const matches = (doc, m) =>
  Object.entries(m).every(([k, v]) =>
    v && typeof v === 'object' && v.$in ? v.$in.includes(doc[k]) : doc[k] === v
  );

const FakeQuestion = {
  aggregate: async (pipe) => {
    const match = pipe[0].$match;
    const size = pipe[1].$sample.size;
    const pool = bank.filter((q) => matches(q, match)).sort(() => Math.random() - 0.5);
    return pool.slice(0, size);
  },
  findById: async (id) => bank.find((q) => q._id === id) || null
};

const sessions = [];
class FakeSession {
  constructor(d) {
    Object.assign(this, { answers: [], turns: [], status: 'in_progress', report: null }, d);
    this._id = `s${sessions.length + 1}`;
    this.interview = { ...d.interview };
  }
  async save() { return this; }
  markModified() {}
  static async create(d) { const s = new FakeSession(d); sessions.push(s); return s; }
  static async findOne(q) {
    return sessions.find((s) => s._id === q._id && String(s.user) === String(q.user) && (!q.type || s.type === q.type)) || null;
  }
}

const users = {};
const makeUser = (id, name) => {
  users[id] = {
    _id: id, name, currentStreak: 0, longestStreak: 0, lastPracticeDay: '',
    todayAnswers: 0, totalAnswers: 0, dailyGoal: 5, async save() { return this; }
  };
};
const FakeUser = { findById: async (id) => users[id] || null };

const inject = (rel, exports) => {
  const p = require.resolve(path.join(__dirname, rel));
  require.cache[p] = { id: p, filename: p, loaded: true, exports };
};
inject('../models/Question', FakeQuestion);
inject('../models/Session', FakeSession);
inject('../models/User', FakeUser);

const express = require('express');
const jwt = require('jsonwebtoken');
const interviewRoutes = require('../routes/interview');
const progress = require('../utils/progress');
const { evaluateWithLLM } = require('../utils/llmEvaluate');
const { evaluateAnswer } = require('../utils/evaluate');
const { ruleReport, summarizeSession } = require('../utils/sessionStats');
const { validQuestion } = require('../utils/aiTools');

function startServer() {
  const app = express();
  app.use(express.json());
  app.use('/api/interview', interviewRoutes);
  return new Promise((resolve) => {
    const server = http.createServer(app).listen(0, () => resolve(server));
  });
}
const call = async (server, method, url, token, body) => {
  const res = await fetch(`http://localhost:${server.address().port}${url}`, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: res.status, body: await res.json() };
};

// ---------- tests ----------
test('question bank is consistent', () => {
  assert.ok(bank.length >= 90);
  bank.filter((q) => q.category === 'mcq').forEach((q) => {
    assert.strictEqual(q.options.length, 4);
    assert.ok(q.correctOptionIndex >= 0 && q.correctOptionIndex < 4);
  });
  bank.filter((q) => q.category !== 'mcq').forEach((q) => assert.ok(q.keywords.length > 0));
});

test('streak: starts, continues, resets', async () => {
  makeUser('u1', 'Test User');
  process.env.TZ_OFFSET_MINUTES = '0';
  const realNow = Date.now;
  const day = (d) => { Date.now = () => Date.parse(`2026-03-${d}T12:00:00Z`); global.Date = class extends Date { constructor(...a) { a.length ? super(...a) : super(Date.parse(`2026-03-${d}T12:00:00Z`)); } static now() { return Date.parse(`2026-03-${d}T12:00:00Z`); } }; };
  const RealDate = global.Date;
  try {
    day('10'); let p = await progress.recordPractice('u1'); assert.strictEqual(p.currentStreak, 1);
    await progress.recordPractice('u1'); assert.strictEqual(users.u1.todayAnswers, 2);
    day('11'); p = await progress.recordPractice('u1'); assert.strictEqual(p.currentStreak, 2); assert.strictEqual(p.todayAnswers, 1);
    day('14'); // missed days: stored streak is stale, display must be 0
    assert.strictEqual(progress.effectiveProgress(users.u1).currentStreak, 0);
    p = await progress.recordPractice('u1'); assert.strictEqual(p.currentStreak, 1);
    assert.strictEqual(users.u1.longestStreak, 2);
  } finally { global.Date = RealDate; Date.now = realNow; }
});

test('AI evaluation falls back to rules in every failure mode', async () => {
  const q = { category: 'technical', topic: 'React', text: 'What is the Virtual DOM?', keywords: ['virtual dom', 'diffing'], idealAnswerNotes: 'x' };
  const rule = (qq, a) => evaluateAnswer(qq, a);
  const ans = 'The virtual dom is a copy and React does diffing to update the real dom efficiently';

  assert.strictEqual((await evaluateWithLLM(q, ans, rule)).score, evaluateAnswer(q, ans).score); // no key

  process.env.GEMINI_API_KEY = 'k';
  const realFetch = global.fetch;
  const origError = console.error; console.error = () => {};
  try {
    global.fetch = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"score":91,"feedback":"Great","suggestions":["a"],"matchedConcepts":["diffing"],"missedConcepts":[]}' }] } }] }) });
    assert.strictEqual((await evaluateWithLLM(q, ans, rule)).score, 91);

    global.fetch = async () => ({ ok: false, status: 429 });
    assert.strictEqual((await evaluateWithLLM(q, ans, rule)).score, evaluateAnswer(q, ans).score);

    global.fetch = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'not json' }] } }] }) });
    assert.strictEqual((await evaluateWithLLM(q, ans, rule)).score, evaluateAnswer(q, ans).score);
  } finally { global.fetch = realFetch; console.error = origError; delete process.env.GEMINI_API_KEY; }
});

test('AI question validation rejects malformed output', () => {
  assert.strictEqual(validQuestion({ category: 'mcq', text: 'Which is right here?', options: ['a', 'b'], correctOptionIndex: 0 }), null);
  assert.strictEqual(validQuestion({ category: 'technical', text: 'Explain closures please', keywords: [] }), null);
  assert.ok(validQuestion({ category: 'technical', text: 'Explain closures please', keywords: ['scope'] }));
  assert.ok(validQuestion({ category: 'mcq', text: 'Which one is correct?', options: ['a', 'b', 'c', 'd'], correctOptionIndex: 2 }));
});

test('report fallback summarises strengths and gaps', () => {
  const s = { answers: [
    { topic: 'React', score: 90, category: 'technical', missedKeywords: [] },
    { topic: 'Node.js', score: 30, category: 'technical', missedKeywords: ['middleware', 'next'] }
  ] };
  const r = ruleReport(s);
  assert.ok(r.strengths[0].includes('React'));
  assert.ok(r.improvements.some((i) => i.includes('Node.js')));
  assert.strictEqual(summarizeSession(s).overallScore, 60);
});

test('full AI interview works end to end without an AI key', async () => {
  makeUser('u2', 'Gayatri Nandini');
  const token = jwt.sign({ id: 'u2' }, process.env.JWT_SECRET);
  const server = await startServer();
  try {
    let r = await call(server, 'POST', '/api/interview/start', token, { role: 'Software Developer', technology: 'MERN', experience: 'Fresher' });
    assert.strictEqual(r.status, 201);
    const id = r.body.interview.id;
    assert.strictEqual(r.body.interview.total, 4);
    assert.ok(r.body.interview.turns[0].text.includes('Hi Gayatri'));
    assert.strictEqual(r.body.interview.turns.length, 2);

    r = await call(server, 'POST', `/api/interview/${id}/reply`, token, { answer: '   ' });
    assert.strictEqual(r.status, 400);

    // a different user cannot touch this interview
    makeUser('u3', 'Other'); const other = jwt.sign({ id: 'u3' }, process.env.JWT_SECRET);
    r = await call(server, 'POST', `/api/interview/${id}/reply`, other, { answer: 'hello' });
    assert.strictEqual(r.status, 404);

    let done = false; let replies = 0;
    while (!done && replies < 12) {
      r = await call(server, 'POST', `/api/interview/${id}/reply`, token, {
        answer: 'I work with the virtual dom, state and props, because components re-render. For example I built a project with hooks and an API.'
      });
      assert.strictEqual(r.status, 200);
      done = r.body.done; replies++;
    }
    assert.strictEqual(replies, 8, 'four rounds x (answer + follow-up answer)');
    assert.ok(done);

    const s = sessions.find((x) => x._id === id);
    assert.strictEqual(s.status, 'completed');
    assert.strictEqual(s.answers.length, 4);
    assert.ok(s.report.summary.length > 10 && s.report.improvements.length > 0);
    assert.strictEqual(typeof s.overallScore, 'number');
    assert.ok(s.turns.some((t) => t.kind === 'followup'));
    assert.strictEqual(s.turns[s.turns.length - 1].kind, 'closing');
    assert.strictEqual(users.u2.totalAnswers, 4);

    r = await call(server, 'POST', `/api/interview/${id}/reply`, token, { answer: 'more' });
    assert.strictEqual(r.status, 400); // finished
  } finally { server.close(); }
});

test('ending early needs at least one answer', async () => {
  makeUser('u4', 'Early Bird');
  const token = jwt.sign({ id: 'u4' }, process.env.JWT_SECRET);
  const server = await startServer();
  try {
    let r = await call(server, 'POST', '/api/interview/start', token, { technology: 'AI/ML' });
    const id = r.body.interview.id;
    r = await call(server, 'POST', `/api/interview/${id}/end`, token);
    assert.strictEqual(r.status, 400);
    await call(server, 'POST', `/api/interview/${id}/reply`, token, { answer: 'Supervised uses labeled data, unsupervised does not, for example clustering.' });
    r = await call(server, 'POST', `/api/interview/${id}/end`, token);
    assert.strictEqual(r.status, 200);
    assert.strictEqual(sessions.find((x) => x._id === id).status, 'completed');
  } finally { server.close(); }
});
