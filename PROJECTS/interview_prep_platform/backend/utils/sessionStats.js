const { computeWeakTopics } = require('./evaluate');

const avg = (arr) => (arr.length ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : 0);

/** Overall score, per-category scores and weak topics for a session. */
function summarizeSession(session) {
  const answers = session.answers || [];
  const by = { technical: [], hr: [], coding: [], mcq: [] };
  answers.forEach((a) => by[a.category] && by[a.category].push(a.score));
  return {
    overallScore: avg(answers.map((a) => a.score)),
    categoryScores: {
      technical: avg(by.technical),
      hr: avg(by.hr),
      coding: avg(by.coding),
      mcq: avg(by.mcq)
    },
    weakTopics: computeWeakTopics(answers)
  };
}

/** Plain, non-AI report used when Gemini is unavailable. */
function ruleReport(session) {
  const answers = session.answers || [];
  const stats = summarizeSession(session);

  const byTopic = {};
  answers.forEach((a) => {
    if (!byTopic[a.topic]) byTopic[a.topic] = [];
    byTopic[a.topic].push(a.score);
  });

  const strengths = Object.entries(byTopic)
    .map(([t, s]) => [t, avg(s)])
    .filter(([, v]) => v >= 70)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([t, v]) => `Solid grasp of ${t} (average ${v}).`);

  const missed = {};
  answers.forEach((a) => (a.missedKeywords || []).forEach((k) => (missed[k] = (missed[k] || 0) + 1)));
  const topMissed = Object.entries(missed)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k]) => k);

  const improvements = stats.weakTopics.slice(0, 3).map((w) => `Revise ${w.topic} (average ${w.avgScore}).`);
  if (topMissed.length) improvements.push(`Work these concepts into your answers: ${topMissed.join(', ')}.`);
  if (!improvements.length) improvements.push('Keep practising with harder questions and timed rounds.');
  if (!strengths.length) strengths.push('You completed the full interview, which builds real confidence.');

  const level = stats.overallScore >= 75 ? 'strong' : stats.overallScore >= 50 ? 'decent' : 'early-stage';
  return {
    summary: `You finished with an overall score of ${stats.overallScore}, which is a ${level} performance. Review the improvement points below and run another round to see your score climb.`,
    strengths,
    improvements
  };
}

module.exports = { summarizeSession, ruleReport };
