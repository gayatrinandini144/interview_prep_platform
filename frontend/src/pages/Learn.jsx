import React, { useEffect, useMemo, useState } from 'react';
import client from '../api/client';
import Icon from '../components/Icon';
import { ALL_TECHS } from '../lib/roles';

const CATS = [['', 'All'], ['technical', 'Technical'], ['coding', 'Coding'], ['hr', 'HR'], ['mcq', 'MCQ']];

export default function Learn() {
  const [tech, setTech] = useState('MERN');
  const [cat, setCat] = useState('');
  const [query, setQuery] = useState('');
  const [questions, setQuestions] = useState([]);
  const [open, setOpen] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    client.get('/questions/learn', { params: { technology: tech, category: cat || undefined } })
      .then(({ data }) => setQuestions(data.questions))
      .catch((err) => setError(err.response?.data?.message || 'Could not load questions.'))
      .finally(() => setLoading(false));
  }, [tech, cat]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? questions.filter((x) => x.text.toLowerCase().includes(q) || x.topic.toLowerCase().includes(q)) : questions;
  }, [questions, query]);

  const toggle = (id) => setOpen((o) => ({ ...o, [id]: !o[id] }));
  const allOpen = shown.length > 0 && shown.every((q) => open[q._id]);

  return (
    <div className="mx-auto max-w-3xl rise">
      <p className="eyebrow">Learn mode</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Study before you practise</h1>
      <p className="mb-6 mt-1 text-muted">Read the question, think of your own answer, then reveal the model answer.</p>

      <div className="card mb-5 space-y-4 p-4">
        <div className="flex flex-wrap gap-2">
          {ALL_TECHS.map((t) => (
            <button key={t} onClick={() => setTech(t)}
              className={`rounded-xl border px-3.5 py-1.5 text-sm font-semibold transition ${tech === t ? 'border-brand bg-brand text-on-brand' : 'border-line bg-surface hover:bg-soft'}`}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {CATS.map(([key, label]) => (
            <button key={key} onClick={() => setCat(key)}
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${cat === key ? 'bg-ink text-bg' : 'bg-soft text-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
          <input className="field ml-auto !w-full sm:!w-56" placeholder="Search questions…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="font-semibold text-muted">{loading ? 'Loading…' : `${shown.length} question${shown.length === 1 ? '' : 's'}`}</span>
        {shown.length > 0 && (
          <button className="font-semibold text-brand" onClick={() => setOpen(Object.fromEntries(shown.map((q) => [q._id, !allOpen])))}>
            {allOpen ? 'Hide all answers' : 'Reveal all answers'}
          </button>
        )}
      </div>

      {error && <p className="rounded-xl bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}

      <div className="space-y-3">
        {shown.map((q) => (
          <div key={q._id} className="card p-5">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="chip">{q.category === 'mcq' ? 'MCQ' : q.category === 'hr' ? 'HR' : q.category}</span>
              <span className="eyebrow">{q.topic}</span>
              <span className="chip">{q.difficulty}</span>
              {q.source === 'ai' && <span className="chip !border-accent/30 !bg-accent/10 !text-accent">AI</span>}
            </div>
            <p className="font-bold leading-snug">{q.text}</p>

            {open[q._id] ? (
              <div className="mt-4 space-y-3 rounded-xl bg-soft/70 p-4 text-sm">
                {q.category === 'mcq' ? (
                  <div className="space-y-2">
                    {q.options.map((o, i) => (
                      <div key={i} className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${i === q.correctOptionIndex ? 'border-good bg-good/10 font-semibold' : 'border-line opacity-70'}`}>
                        <span className="font-mono text-xs font-bold">{String.fromCharCode(65 + i)}</span> {o}
                        {i === q.correctOptionIndex && <Icon name="check" size={15} className="ml-auto text-good" />}
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <p className="leading-relaxed">{q.idealAnswerNotes || 'Answer in your own words, using a short example.'}</p>
                    {q.keywords?.length > 0 && (
                      <div>
                        <p className="eyebrow mb-1.5">Key concepts to mention</p>
                        <div className="flex flex-wrap gap-1.5">{q.keywords.map((k) => <span key={k} className="chip !border-brand/30 !bg-brand-soft !text-brand">{k}</span>)}</div>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <button onClick={() => toggle(q._id)} className="btn btn-ghost mt-4 !py-2"><Icon name="eye" size={15} /> Reveal answer</button>
            )}
            {open[q._id] && <button onClick={() => toggle(q._id)} className="mt-3 text-xs font-semibold text-muted hover:text-ink">Hide answer</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
