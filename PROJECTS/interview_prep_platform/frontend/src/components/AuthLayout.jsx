import React from 'react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import Icon from './Icon';

const POINTS = [
  'AI interviewer that asks follow-ups on your own answers',
  'Instant scores with a model answer for every question',
  'Streaks, belts and a dashboard that shows what to fix next'
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#2B3FD6] via-[#4A3FE0] to-[#7C4DFF] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-[#FF7A1A]/25 blur-3xl" />
        <div className="relative flex items-center gap-2.5 text-lg font-extrabold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-sm">PD</span>
          PrepDojo
        </div>
        <div className="relative">
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">
            Practise like it is the real interview.
          </h2>
          <ul className="mt-8 space-y-4">
            {POINTS.map((p) => (
              <li key={p} className="flex items-start gap-3 text-white/90">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/20">
                  <Icon name="check" size={14} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/60">Free to use. Built for freshers.</p>
      </div>

      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden"><Logo /></div>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mb-8 mt-1.5 text-sm text-muted">{subtitle}</p>
          {children}
          <p className="mt-6 text-sm text-muted">{footer}</p>
        </div>
      </div>
    </div>
  );
}
