import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import ScoreGauge from '../components/ScoreGauge';
import Icon from '../components/Icon';

const TABS = [['all', 'All'], ['standard', 'Practice'], ['interview', 'AI interviews']];

export default function History() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');

  useEffect(() => {
    client.get('/sessions').then(({ data }) => setSessions(data.sessions)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-20 text-center text-muted">Loading history…</div>;

  const list = sessions.filter((s) => tab === 'all' || s.type === tab);

  return (
    <div className="mx-auto max-w-3xl rise">
      <p className="eyebrow">History</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Your training log</h1>

      <div className="mb-5 mt-5 inline-flex rounded-xl border border-line bg-surface p-1">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${tab === key ? 'bg-brand text-on-brand' : 'text-muted hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-muted">Nothing here yet.</p>
          <Link to="/setup" className="btn btn-primary mt-4">Start a session</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((s) => {
            const completed = s.status === 'completed';
            const to = completed ? `/results/${s._id}` : s.type === 'interview' ? `/interview/${s._id}` : '/setup';
            return (
              <Link key={s._id} to={to} className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-brand/40">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${s.type === 'interview' ? 'bg-accent/15 text-accent' : 'bg-brand-soft text-brand'}`}>
                  <Icon name={s.type === 'interview' ? 'chat' : 'target'} size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{s.type === 'interview' ? 'AI interview' : s.mode === 'mock' ? 'Mock practice' : 'Practice'} · {s.technology}</p>
                  <p className="text-xs text-muted">{s.role} · {new Date(s.createdAt).toLocaleString()} · {s.answers.length} answered</p>
                </div>
                {completed ? <ScoreGauge score={s.overallScore} size={64} showBelt={false} stroke={10} /> : <span className="chip !border-warn/40 !text-warn">{s.type === 'interview' ? 'Resume' : 'Unfinished'}</span>}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
