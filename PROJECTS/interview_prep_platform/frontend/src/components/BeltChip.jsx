import React from 'react';
import { beltFor, BELTS, beltIndex } from '../lib/belts';

export function BeltChip({ score }) {
  const belt = beltFor(score);
  return (
    <span className="chip">
      <span className="h-2.5 w-2.5 rounded-full border border-line" style={{ background: belt.ring }} />
      {belt.name}
    </span>
  );
}

/** Five-step ladder filled up to the current belt. */
export function BeltLadder({ score = 0 }) {
  const idx = beltIndex(score);
  return (
    <div className="flex gap-1.5" aria-hidden="true">
      {BELTS.map((b, i) => (
        <div
          key={b.name}
          className="h-2 flex-1 rounded-full"
          style={{ background: i <= idx ? b.ring : 'rgb(var(--c-line))' }}
        />
      ))}
    </div>
  );
}
