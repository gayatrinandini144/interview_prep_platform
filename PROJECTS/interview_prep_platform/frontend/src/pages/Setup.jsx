import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import OptionGroup from '../components/OptionGroup';
import Icon from '../components/Icon';
import { ROLE_TECH_MAP, ROLES, LEVELS } from '../lib/roles';
import { startPractice } from '../lib/startPractice';
import { useFeatures } from '../lib/useFeatures';

export default function Setup() {
  const navigate = useNavigate();
  const features = useFeatures();
  const [role, setRole] = useState('Software Developer');
  const [technology, setTechnology] = useState('MERN');
  const [experience, setExperience] = useState('Fresher');
  const [mode, setMode] = useState('practice');
  const [aiExtra, setAiExtra] = useState(false);
  const [weak, setWeak] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    client.get('/sessions/stats/dashboard').then(({ data }) => setWeak(data.weakTopics || [])).catch(() => {});
  }, []);

  async function begin(topics) {
    setLoading(true);
    setError('');
    try {
      const { id, questions } = await startPractice({
        role: topics ? 'Weak-topic drill' : role,
        technology: topics ? 'Mixed' : technology,
        experience, mode, topics, aiExtra: !topics && aiExtra
      });
      navigate(`/session/${id}`, { state: { questions, mode } });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the session.');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl rise">
      <p className="eyebrow">Practice</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Set up your session</h1>
      <p className="mb-7 mt-1 text-muted">Eight to ten questions across technical, coding, HR and MCQ rounds.</p>

      {weak.length > 0 && (
        <button type="button" onClick={() => begin(weak.map((w) => w.topic))} disabled={loading}
          className="card mb-5 flex w-full items-center gap-4 border-accent/40 bg-accent/10 p-4 text-left transition hover:-translate-y-0.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent"><Icon name="sparkle" size={20} /></span>
          <span className="flex-1">
            <span className="block font-bold">Drill my weak topics</span>
            <span className="block text-sm text-muted">{weak.slice(0, 3).map((w) => w.topic).join(', ')}</span>
          </span>
          <Icon name="arrow" size={18} className="text-muted" />
        </button>
      )}

      <div className="card space-y-7 p-6 sm:p-7">
        <OptionGroup step="1" label="Role" options={ROLES} value={role}
          onChange={(r) => { setRole(r); setTechnology(ROLE_TECH_MAP[r][0]); }} />
        <OptionGroup step="2" label="Technology / skills" options={ROLE_TECH_MAP[role]} value={technology} onChange={setTechnology} />
        <OptionGroup step="3" label="Experience" options={LEVELS} value={experience} onChange={setExperience} />

        <div>
          <p className="mb-2.5 flex items-center gap-2 text-sm font-bold">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs text-brand">4</span>
            Mode
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['practice', 'Practice', 'Relaxed. 3 minutes per question.'],
              ['mock', 'Mock interview', 'Pressure on. 90 seconds per question.']
            ].map(([key, title, text]) => (
              <button key={key} type="button" onClick={() => setMode(key)}
                className={`rounded-xl border p-4 text-left transition ${mode === key ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-soft'}`}>
                <p className="font-bold">{title}</p>
                <p className="mt-0.5 text-sm text-muted">{text}</p>
              </button>
            ))}
          </div>
        </div>

        {features.ai && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 transition hover:bg-soft">
            <input type="checkbox" checked={aiExtra} onChange={(e) => setAiExtra(e.target.checked)} className="mt-1 h-4 w-4 accent-[rgb(var(--c-brand))]" />
            <span>
              <span className="block text-sm font-bold">Add 3 fresh AI-written questions</span>
              <span className="block text-sm text-muted">New questions for your role and stack, so you never see the same set twice.</span>
            </span>
          </label>
        )}

        {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}

        <button onClick={() => begin()} disabled={loading} className="btn btn-primary btn-lg w-full">
          {loading ? 'Preparing questions…' : 'Start session'} {!loading && <Icon name="arrow" size={18} />}
        </button>
      </div>
    </div>
  );
}
