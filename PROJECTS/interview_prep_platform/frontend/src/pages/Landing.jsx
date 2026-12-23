import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import Icon from '../components/Icon';
import ScoreGauge from '../components/ScoreGauge';
import { BELTS } from '../lib/belts';

const FEATURES = [
  { icon: 'chat', title: 'AI mock interviewer', text: 'A real conversation: it reads your answer, reacts, and asks a follow-up before moving on.' },
  { icon: 'target', title: 'Scored practice', text: 'Technical, coding, HR and MCQ rounds for your role and stack, scored the moment you submit.' },
  { icon: 'book', title: 'Learn mode', text: 'Browse the whole question bank with model answers and key concepts before you practise.' },
  { icon: 'sparkle', title: 'Weak-topic drill', text: 'PrepDojo finds the topics dragging your score down and builds a session just for them.' },
  { icon: 'mic', title: 'Speak your answers', text: 'Voice input, a read-aloud interviewer and live filler-word counts train your delivery.' },
  { icon: 'flame', title: 'Streaks and belts', text: 'Daily goals, badges and a White-to-Black belt ladder keep you coming back.' }
];

const STEPS = [
  ['1', 'Pick your role and stack', 'MERN, MEAN, Java, Python, AI/ML or Data Science.'],
  ['2', 'Practise or face the AI', 'Timed rounds, a live interviewer, or a quick study session.'],
  ['3', 'Fix what the report shows', 'Weak topics, model answers and a belt that climbs as you improve.']
];

export default function Landing() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/home" replace />;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/login" className="btn btn-ghost">Log in</Link>
          <Link to="/register" className="btn btn-primary hidden sm:inline-flex">Get started</Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-10 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
        <div className="rise">
          <span className="chip !border-brand/30 !bg-brand-soft !text-brand">
            <Icon name="sparkle" size={13} /> New: conversational AI interviews
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Ace your next interview, one{' '}
            <span className="bg-gradient-to-r from-brand to-[#8B5CF6] bg-clip-text text-transparent">belt</span> at a time.
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            Practise with a live AI interviewer, get scored instantly, and see exactly which topics to fix next. Made for freshers.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn btn-primary btn-lg">
              Start free <Icon name="arrow" size={18} />
            </Link>
            <Link to="/login" className="btn btn-ghost btn-lg">I have an account</Link>
          </div>
          <div className="mt-8 flex items-center gap-2">
            {BELTS.map((b) => (
              <span key={b.name} className="h-2.5 w-9 rounded-full" style={{ background: b.ring }} title={b.name} />
            ))}
            <span className="ml-2 text-xs font-semibold text-muted">White to Black Belt</span>
          </div>
        </div>

        {/* Product preview */}
        <div className="card rise p-5 lg:rotate-1" style={{ animationDelay: '0.1s' }}>
          <div className="mb-4 flex items-center justify-between">
            <span className="eyebrow">AI interview · Round 2 of 4</span>
            <span className="chip">MERN</span>
          </div>
          <div className="space-y-3">
            <div className="flex gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand text-xs font-extrabold text-on-brand">AI</span>
              <p className="rounded-2xl rounded-tl-sm bg-soft px-4 py-2.5 text-sm">
                What is the Virtual DOM and how does React use it to update the UI efficiently?
              </p>
            </div>
            <div className="flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand px-4 py-2.5 text-sm text-on-brand">
                React keeps a lightweight copy of the DOM, diffs it against the previous one and only patches what changed.
              </p>
            </div>
            <div className="flex gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand text-xs font-extrabold text-on-brand">AI</span>
              <p className="rounded-2xl rounded-tl-sm bg-soft px-4 py-2.5 text-sm">
                Nice. How does reconciliation decide whether to re-render a component?
              </p>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-4 rounded-2xl border border-line bg-soft/60 p-3">
            <ScoreGauge score={82} size={84} />
            <div>
              <p className="text-sm font-bold">Answer scored 82</p>
              <p className="text-xs text-muted">Brown Belt. Mention keys and batching to reach Black.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <h2 className="text-3xl font-extrabold tracking-tight">Everything you need to get interview-ready</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-5 transition hover:-translate-y-0.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon name={f.icon} size={19} />
              </span>
              <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map(([n, title, text]) => (
            <div key={n} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-base font-bold text-on-accent">{n}</span>
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20 pt-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2B3FD6] via-[#4A3FE0] to-[#7C4DFF] p-10 text-center text-white sm:p-14">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Your first belt is one session away.</h2>
          <p className="mx-auto mt-3 max-w-md text-white/80">Free, no card. Start with a 10-minute round today.</p>
          <Link to="/register" className="btn mt-7 bg-white text-[#2B3FD6] hover:bg-white/90 btn-lg">Create your account</Link>
        </div>
      </section>

      <footer className="border-t border-line py-6 text-center text-xs text-muted">PrepDojo · Interview practice for freshers</footer>
    </div>
  );
}
