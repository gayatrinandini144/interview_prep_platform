const User = require('../models/User');

const offsetMinutes = () => Number(process.env.TZ_OFFSET_MINUTES || 330);

/** 'YYYY-MM-DD' for a moment, in the app's timezone (default India). */
function dayKey(date = new Date()) {
  return new Date(date.getTime() + offsetMinutes() * 60000).toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}

/** Streak shown to the user: it only counts if they practised today or yesterday. */
function effectiveProgress(user, today = dayKey()) {
  const last = user.lastPracticeDay || '';
  const alive = last === today || (last && daysBetween(last, today) === 1);
  return {
    currentStreak: alive ? user.currentStreak : 0,
    longestStreak: user.longestStreak,
    todayAnswers: last === today ? user.todayAnswers : 0,
    totalAnswers: user.totalAnswers,
    dailyGoal: user.dailyGoal
  };
}

/** Call once per answered question: updates streak, today's count and total. */
async function recordPractice(userId, count = 1) {
  const user = await User.findById(userId);
  if (!user) return null;

  const today = dayKey();
  if (user.lastPracticeDay !== today) {
    const continues = user.lastPracticeDay && daysBetween(user.lastPracticeDay, today) === 1;
    user.currentStreak = continues ? user.currentStreak + 1 : 1;
    user.todayAnswers = 0;
    user.lastPracticeDay = today;
  }
  user.todayAnswers += count;
  user.totalAnswers += count;
  user.longestStreak = Math.max(user.longestStreak, user.currentStreak);
  await user.save();
  return effectiveProgress(user, today);
}

const BADGES = [
  { id: 'first-session', name: 'First Steps', desc: 'Complete your first session', test: (s) => s.sessions >= 1 },
  { id: 'ten-answers', name: 'Warming Up', desc: 'Answer 10 questions', test: (s) => s.totalAnswers >= 10 },
  { id: 'hundred-answers', name: 'Century', desc: 'Answer 100 questions', test: (s) => s.totalAnswers >= 100 },
  { id: 'streak-3', name: 'On a Roll', desc: 'Practise 3 days in a row', test: (s) => s.longestStreak >= 3 },
  { id: 'streak-7', name: 'Week Warrior', desc: 'Practise 7 days in a row', test: (s) => s.longestStreak >= 7 },
  { id: 'interviewed', name: 'Face to Face', desc: 'Finish an AI mock interview', test: (s) => s.interviews >= 1 },
  { id: 'green-belt', name: 'Green Belt', desc: 'Score 60 or more in a session', test: (s) => s.bestScore >= 60 },
  { id: 'black-belt', name: 'Black Belt', desc: 'Score 90 or more in a session', test: (s) => s.bestScore >= 90 }
];

function computeBadges(stats) {
  return BADGES.map((b) => ({ id: b.id, name: b.name, desc: b.desc, earned: Boolean(b.test(stats)) }));
}

module.exports = { dayKey, daysBetween, effectiveProgress, recordPractice, computeBadges };
