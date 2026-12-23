import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import OptionGroup from '../components/OptionGroup';
import Icon from '../components/Icon';
import { ROLE_TECH_MAP, ROLES, LEVELS } from '../lib/roles';
import { useFeatures } from '../lib/useFeatures';

const STEPS = [
  ['Four rounds', 'An introduction, two technical or coding questions, and a behavioural question.'],
  ['A follow-up on each', 'After every answer the interviewer reacts and digs deeper, just like a real panel.'],
  ['A full report', 'Strengths, gaps and a score for every answer, plus your belt.']
];

export default function InterviewStart() {
  const navigate = useNavigate();
  const features = useFeatures();
  const [role, setRole] = useState('Software Developer');
  const [technology, setTechnology] = useState('MERN');
  const [experience, setExperience] = useState('Fresher');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    setLoading(true);
    setError('');
    try {
      const { data } = await client.post('/interview/start', { role, technology, experience });
      navigate(`/interview/${data.interview.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the interview.');
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl rise">
      <p className="eyebrow">AI mock interview</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Sit down with the interviewer</h1>
      <p className="mb-7 mt-1 text-muted">A live, turn-by-turn interview. Answer in your own words, by typing or speaking.</p>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {STEPS.map(([title, text], i) => (
          <div key={title} className="card p-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-soft font-mono text-xs font-bold text-brand">{i + 1}</span>
            <p className="mt-3 text-sm font-bold">{title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{text}</p>
          </div>
        ))}
      </div>

      <div className={`mb-5 flex items-start gap-3 rounded-2xl border p-4 text-sm ${features.ai ? 'border-good/30 bg-good/10' : 'border-line bg-soft/60'}`}>
        <Icon name="sparkle" size={18} className={features.ai ? 'text-good' : 'text-muted'} />
        <p>
          {features.ai
            ? <><b>AI interviewer is on.</b> Follow-up questions are written live from your answers and your report is AI-written.</>
            : <><b>Basic mode.</b> Follow-ups come from the question bank and scoring is rule-based. The server owner can add a Gemini key to switch on the live AI interviewer.</>}
        </p>
      </div>

      <div className="card space-y-7 p-6 sm:p-7">
        <OptionGroup label="Role" options={ROLES} value={role} onChange={(r) => { setRole(r); setTechnology(ROLE_TECH_MAP[r][0]); }} />
        <OptionGroup label="Technology / skills" options={ROLE_TECH_MAP[role]} value={technology} onChange={setTechnology} />
        <OptionGroup label="Experience" options={LEVELS} value={experience} onChange={setExperience} />
        {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}
        <button onClick={start} disabled={loading} className="btn btn-primary btn-lg w-full">
          {loading ? 'Joining the interview…' : 'Begin interview'} {!loading && <Icon name="arrow" size={18} />}
        </button>
      </div>
    </div>
  );
}
