import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import client from '../api/client';
import ScoreGauge from '../components/ScoreGauge';
import { BeltChip, BeltLadder } from '../components/BeltChip';
import Icon from '../components/Icon';
import { beltFor } from '../lib/belts';
import { startPractice } from '../lib/startPractice';

const CATEGORY_LABEL = { technical: 'Technical', hr: 'HR', coding: 'Coding', mcq: 'MCQ' };

function plainSummary(score) {
  if (score >= 90) return 'Outstanding. You answered like someone ready for the job.';
  if (score >= 75) return 'Strong session. A little more depth on the weaker answers will push you to Black Belt.';
  if (score >= 60) return 'Good progress. Tighten up the topics below and your belt will climb quickly.';
  if (score >= 40) return 'A decent start. Review the model answers and try again to lift your score.';
  return 'Everyone starts here. Use Learn mode on the weak topics, then run another session.';
}

export default function Results() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [drilling, setDrilling] = useState(false);

  useEffect(() => {
    client.get(`/sessions/${sessionId}`)
      .then(({ data }) => setSession(data.session))
      .catch((err) => setError(err.response?.data?.message || 'Could not load these results.'));
  }, [sessionId]);

  async function drill() {
    setDrilling(true);
    try {
      const { id, questions } = await startPractice({
        role: 'Weak-topic drill', technology: 'Mixed', experience: 'Fresher', mode: 'practice',
        topics: session.weakTopics.map((w) => w.topic)
      });
      navigate(`/session/${id}`, { state: { questions, mode: 'practice' } });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start the drill.');
      setDrilling(false);
    }
  }

  if (error) return <div className="card mx-auto max-w-md p-8 text-center text-muted">{error}</div>;
  if (!session) return <div className="py-20 text-center text-muted">Loading your report…</div>;

  const isInterview = session.type === 'interview';
  const belt = beltFor(session.overallScore);
  const cats = ['technical', 'coding', 'hr', 'mcq'].filter((c) => session.answers.some((a) => a.category === c));

  return (
    <div className="space-y-6">
      <div className="card rise relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/10 blur-2xl" />
        <div className="relative flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <ScoreGauge score={session.overallScore} size={170} stroke={8} />
          <div className="flex-1">
            <p className="eyebrow">{isInterview ? 'AI interview report' : 'Session report'}</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight">You earned a {belt.name}</h1>
            <p className="mt-1 text-sm text-muted">{session.role} · {session.technology} · {session.experience}</p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed">{isInterview && session.report?.summary ? session.report.summary : plainSummary(session.overallScore)}</p>
            <div className="mt-4 max-w-sm"><BeltLadder score={session.overallScore} /></div>
          </div>
        </div>
      </div>

      {cats.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cats.map((c) => (
            <div key={c} className="card flex flex-col items-center p-4">
              <ScoreGauge score={session.categoryScores?.[c] || 0} size={84} showBelt={false} stroke={10} />
              <p className="-mt-1 text-xs font-bold uppercase tracking-wide text-muted">{CATEGORY_LABEL[c]}</p>
            </div>
          ))}
        </div>
      )}

      {isInterview && session.report && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card p-5">
            <p className="flex items-center gap-2 font-bold text-good"><Icon name="check" size={17} /> Strengths</p>
            <ul className="mt-3 space-y-2 text-sm">
              {(session.report.strengths || []).map((s, i) => <li key={i} className="flex gap-2"><span className="text-good">•</span>{s}</li>)}
            </ul>
          </div>
          <div className="card p-5">
            <p className="flex items-center gap-2 font-bold text-warn"><Icon name="sparkle" size={17} /> Work on these</p>
            <ul className="mt-3 space-y-2 text-sm">
              {(session.report.improvements || []).map((s, i) => <li key={i} className="flex gap-2"><span className="text-warn">•</span>{s}</li>)}
            </ul>
          </div>
        </div>
      )}

      {session.weakTopics?.length > 0 && (
        <div className="card flex flex-col gap-4 border-accent/40 bg-accent/10 p-5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-bold">Train these next</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {session.weakTopics.map((w) => <span key={w.topic} className="chip">{w.topic} · {w.avgScore}</span>)}
            </div>
          </div>
          <button onClick={drill} disabled={drilling} className="btn btn-accent">
            {drilling ? 'Building drill…' : 'Drill these topics'} <Icon name="arrow" size={16} />
          </button>
        </div>
      )}

      <div>
        <h2 className="mb-3 text-lg font-extrabold">Question by question</h2>
        <div className="space-y-2.5">
          {session.answers.map((a, i) => (
            <details key={i} className="card group p-4 open:shadow-card">
              <summary className="flex cursor-pointer list-none items-center gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold text-white" style={{ background: beltFor(a.score).ring === 'rgb(var(--c-ink))' ? '#0F172A' : beltFor(a.score).ring }}>
                  {a.score}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="eyebrow block">{CATEGORY_LABEL[a.category]} · {a.topic}</span>
                  <span className="block truncate text-sm font-semibold">{a.questionText}</span>
                </span>
                <span className="text-xs font-semibold text-muted group-open:hidden">Details</span>
              </summary>
              <div className="mt-4 space-y-3 border-t border-line pt-4 text-sm">
                {a.category !== 'mcq' && a.userAnswer && (
                  <div><p className="eyebrow mb-1">Your answer</p><p className="whitespace-pre-wrap rounded-xl bg-soft p-3 leading-relaxed">{a.userAnswer}</p></div>
                )}
                <div><p className="eyebrow mb-1">Feedback</p><p className="leading-relaxed">{a.feedback}</p></div>
                {a.suggestions?.length > 0 && <ul className="space-y-1">{a.suggestions.map((s, j) => <li key={j} className="text-muted">→ {s}</li>)}</ul>}
                {(a.matchedKeywords?.length > 0 || a.missedKeywords?.length > 0) && (
                  <div className="flex flex-wrap gap-1.5">
                    {a.matchedKeywords.map((k) => <span key={k} className="chip !border-good/30 !bg-good/10 !text-good">{k}</span>)}
                    {a.missedKeywords.map((k) => <span key={k} className="chip !border-bad/30 !bg-bad/10 !text-bad">{k}</span>)}
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>

      {isInterview && session.turns?.length > 0 && (
        <details className="card p-5">
          <summary className="cursor-pointer font-bold">Full interview transcript</summary>
          <div className="mt-4 space-y-3 text-sm">
            {session.turns.map((t, i) => (
              <div key={i}>
                <p className="eyebrow">{t.role === 'interviewer' ? 'Interviewer' : 'You'}</p>
                <p className="mt-0.5 whitespace-pre-wrap leading-relaxed">{t.text}</p>
              </div>
            ))}
          </div>
        </details>
      )}

      <div className="no-print flex flex-wrap justify-center gap-3 pb-4">
        <Link to={isInterview ? '/interview' : '/setup'} className="btn btn-primary">Train again</Link>
        <button onClick={() => window.print()} className="btn btn-ghost"><Icon name="print" size={16} /> Save as PDF</button>
        <Link to="/home" className="btn btn-ghost">Back home</Link>
      </div>
    </div>
  );
}
