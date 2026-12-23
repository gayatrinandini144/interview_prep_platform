import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar
} from 'recharts';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Icon from '../components/Icon';
import ScoreGauge from '../components/ScoreGauge';
import { BeltChip, BeltLadder } from '../components/BeltChip';
import { beltFor } from '../lib/belts';
import { startPractice } from '../lib/startPractice';

const CATEGORY_LABEL = { technical: 'Technical', hr: 'HR', coding: 'Coding', mcq: 'MCQ' };

function ActionCard({ to, onClick, icon, title, text, tag, disabled }) {
  const inner = (
    <>
      <div className="flex items-start justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <Icon name={icon} size={19} />
        </span>
        {tag && <span className="chip !border-accent/30 !bg-accent/10 !text-accent">{tag}</span>}
      </div>
      <h3 className="mt-4 font-bold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </>
  );
  const cls = `card block p-5 text-left transition ${
    disabled ? 'opacity-55' : 'hover:-translate-y-0.5 hover:border-brand/40'
  }`;
  if (to) return <Link to={to} className={cls}>{inner}</Link>;
  return <button type="button" onClick={onClick} disabled={disabled} className={`${cls} w-full`}>{inner}</button>;
}

export default function Home() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [prog, setProg] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drilling, setDrilling] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.allSettled([
      client.get('/sessions/stats/dashboard'),
      client.get('/progress'),
      client.get('/sessions')
    ]).then(([a, b, c]) => {
      if (a.status === 'fulfilled') setStats(a.value.data);
      if (b.status === 'fulfilled') setProg(b.value.data);
      if (c.status === 'fulfilled') setRecent(c.value.data.sessions.slice(0, 4));
      setLoading(false);
    });
  }, []);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const first = (user?.name || '').split(' ')[0];
  const hasData = stats && stats.totalSessions > 0;
  const weak = stats?.weakTopics || [];

  const C = theme === 'dark'
    ? { brand: '#7891FF', accent: '#FF9646', axis: '#8F9AB6', grid: '#28304A', dot: '#131829' }
    : { brand: '#3B5BFF', accent: '#FF7A1A', axis: '#626E8A', grid: '#E2E6F1', dot: '#FFFFFF' };

  async function drillWeakTopics() {
    setDrilling(true);
    setError('');
    try {
      const { id, questions } = await startPractice({
        role: 'Weak-topic drill', technology: 'Mixed', experience: 'Fresher', mode: 'practice',
        topics: weak.map((w) => w.topic)
      });
      navigate(`/session/${id}`, { state: { questions, mode: 'practice' } });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the drill.');
      setDrilling(false);
    }
  }

  async function changeGoal(e) {
    const dailyGoal = Number(e.target.value);
    setProg((p) => ({ ...p, dailyGoal }));
    try { await client.patch('/progress/goal', { dailyGoal }); } catch (err) { /* keep UI value */ }
  }

  if (loading) return <div className="py-20 text-center text-muted">Loading your dojo…</div>;

  const goal = prog?.dailyGoal || 5;
  const done = prog?.todayAnswers || 0;
  const goalPct = Math.min(100, Math.round((done / goal) * 100));
  const latest = stats?.latestScore || 0;

  const trendData = (stats?.trend || []).map((t, i) => ({ name: `#${i + 1}`, score: t.overallScore }));
  const categoryData = Object.entries(stats?.categoryAverages || {}).map(([cat, v]) => ({ name: CATEGORY_LABEL[cat], score: v }));
  const tip = { background: theme === 'dark' ? '#131829' : '#fff', border: `1px solid ${C.grid}`, borderRadius: 12, fontSize: 12 };

  return (
    <div className="space-y-6">
      <div className="rise">
        <p className="eyebrow">{greet}</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {first ? `${first}, ` : ''}ready for today's round?
        </h1>
      </div>

      {/* Progress row */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card flex items-center gap-4 p-5">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <Icon name="flame" size={28} />
          </span>
          <div>
            <p className="font-mono text-3xl font-bold leading-none">{prog?.currentStreak || 0}</p>
            <p className="mt-1 text-sm font-semibold">day streak</p>
            <p className="text-xs text-muted">Longest: {prog?.longestStreak || 0} days</p>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Today's goal</p>
            <select value={goal} onChange={changeGoal} className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-semibold" aria-label="Daily goal">
              {[3, 5, 10, 15, 20].map((n) => <option key={n} value={n}>{n} answers</option>)}
            </select>
          </div>
          <p className="mt-3 font-mono text-2xl font-bold">{done}<span className="text-base text-muted"> / {goal}</span></p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-soft">
            <div className="h-full rounded-full bg-gradient-to-r from-brand to-[#8B5CF6] transition-all duration-700" style={{ width: `${goalPct}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted">{done >= goal ? 'Goal reached. Great work!' : `${goal - done} more to hit today's goal`}</p>
        </div>

        <div className="card flex items-center gap-4 p-5">
          <ScoreGauge score={latest} size={96} />
          <div>
            <p className="text-sm font-bold">Current belt</p>
            <div className="mt-1"><BeltChip score={latest} /></div>
            <p className="mt-2 text-xs text-muted">Best: {stats?.bestScore || 0}</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ActionCard to="/setup" icon="target" title="Practice session" text="Timed rounds with instant scoring." />
        <ActionCard to="/interview" icon="chat" title="AI mock interview" text="A live conversation with follow-ups." tag="New" />
        <ActionCard
          onClick={drillWeakTopics} disabled={!weak.length || drilling} icon="sparkle"
          title={drilling ? 'Building drill…' : 'Weak-topic drill'}
          text={weak.length ? `Focus on ${weak.slice(0, 2).map((w) => w.topic).join(', ')}.` : 'Unlocks after your first scored session.'}
        />
        <ActionCard to="/learn" icon="book" title="Learn mode" text="Study questions with model answers." />
      </div>
      {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}

      {!hasData ? (
        <div className="card p-8 text-center">
          <ScoreGauge score={0} size={110} />
          <h2 className="mt-2 text-xl font-bold">Your dashboard starts with your first session</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted">Finish a practice round or an AI interview and your belt, trends and weak topics will appear here.</p>
          <Link to="/setup" className="btn btn-primary mt-5">Start your first session</Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-5">
              <p className="mb-3 font-bold">Score trend</p>
              <ResponsiveContainer width="100%" height={210}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.grid} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.axis }} stroke={C.grid} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: C.axis }} stroke={C.grid} />
                  <Tooltip contentStyle={tip} />
                  <Line type="monotone" dataKey="score" stroke={C.brand} strokeWidth={3} dot={{ r: 4, stroke: C.brand, strokeWidth: 2, fill: C.dot }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="card p-5">
              <p className="mb-3 font-bold">Average by category</p>
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.grid} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.axis }} stroke={C.grid} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: C.axis }} stroke={C.grid} />
                  <Tooltip contentStyle={tip} cursor={{ fill: C.grid, opacity: 0.4 }} />
                  <Bar dataKey="score" fill={C.accent} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <div className="card p-5">
              <p className="font-bold">Last 14 days</p>
              <div className="mt-3 flex gap-1.5">
                {(prog?.activity || []).map((d) => {
                  const level = d.count === 0 ? 0 : d.count < 3 ? 0.3 : d.count < 6 ? 0.6 : 1;
                  return (
                    <div key={d.date} title={`${d.date}: ${d.count} answers`}
                      className="h-9 flex-1 rounded-lg border border-line"
                      style={{ background: level ? `rgb(var(--c-brand) / ${level})` : 'rgb(var(--c-soft))' }} />
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted">Darker means more answers that day.</p>

              <p className="mb-2 mt-6 font-bold">Recent sessions</p>
              <div className="space-y-2">
                {recent.map((s) => (
                  <Link key={s._id}
                    to={s.status === 'completed' ? `/results/${s._id}` : s.type === 'interview' ? `/interview/${s._id}` : '/setup'}
                    className="flex items-center justify-between rounded-xl border border-line px-3.5 py-2.5 transition hover:bg-soft">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{s.type === 'interview' ? 'AI interview' : 'Practice'} · {s.technology}</p>
                      <p className="text-xs text-muted">{new Date(s.createdAt).toLocaleDateString()}</p>
                    </div>
                    {s.status === 'completed'
                      ? <span className="font-mono text-sm font-bold">{s.overallScore}</span>
                      : <span className="chip">In progress</span>}
                  </Link>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="card p-5">
                <p className="font-bold">Weak-topic radar</p>
                {weak.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">No weak topics right now. Nice.</p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {weak.map((w) => (
                      <div key={w.topic}>
                        <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{w.topic}</span><span className="font-mono text-bad">{w.avgScore}</span></div>
                        <div className="h-2 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-bad" style={{ width: `${w.avgScore}%` }} /></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="card p-5">
                <p className="mb-3 font-bold">Belt progress</p>
                <BeltLadder score={latest} />
                <p className="mt-2 text-xs text-muted">{beltFor(latest).name}. Score 90+ in a session for the Black Belt.</p>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Badges */}
      {prog?.badges && (
        <div className="card p-5">
          <p className="mb-3 font-bold">Badges <span className="text-sm font-medium text-muted">({prog.badges.filter((b) => b.earned).length}/{prog.badges.length})</span></p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {prog.badges.map((b) => (
              <div key={b.id} className={`rounded-xl border p-3 ${b.earned ? 'border-accent/40 bg-accent/10' : 'border-line opacity-55'}`}>
                <Icon name={b.earned ? 'award' : 'lock'} size={18} className={b.earned ? 'text-accent' : 'text-muted'} />
                <p className="mt-1.5 text-sm font-bold">{b.name}</p>
                <p className="text-xs text-muted">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
