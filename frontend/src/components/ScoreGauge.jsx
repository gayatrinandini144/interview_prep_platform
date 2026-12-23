import React from 'react';
import { beltFor } from '../lib/belts';

/** 270-degree gauge coloured by the belt the score earns. */
export default function ScoreGauge({ score = 0, size = 120, showBelt = true, stroke = 9 }) {
  const r = 42;
  const C = 2 * Math.PI * r;
  const arc = 0.75 * C;
  const pct = Math.min(100, Math.max(0, score)) / 100;
  const belt = beltFor(score);

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`Score ${score}, ${belt.name}`}>
      <circle
        cx="50" cy="50" r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={`${arc} ${C}`} transform="rotate(135 50 50)"
        style={{ stroke: 'rgb(var(--c-soft))' }}
      />
      <circle
        cx="50" cy="50" r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={`${arc * pct} ${C}`} transform="rotate(135 50 50)"
        style={{ stroke: belt.ring, transition: 'stroke-dasharray 0.7s ease' }}
      />
      <text x="50" y={showBelt ? 53 : 58} textAnchor="middle" fontSize="26" fontWeight="700"
        style={{ fill: 'rgb(var(--c-ink))', fontFamily: 'JetBrains Mono, monospace' }}>
        {score}
      </text>
      {showBelt && (
        <text x="50" y="68" textAnchor="middle" fontSize="8" fontWeight="700"
          style={{ fill: 'rgb(var(--c-muted))', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          {belt.short}
        </text>
      )}
    </svg>
  );
}
