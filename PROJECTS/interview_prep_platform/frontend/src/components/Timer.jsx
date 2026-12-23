import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

/** Countdown timer. Calls onExpire once at 0. Change the `key` prop to reset it. */
export default function Timer({ seconds = 90, onExpire, running = true }) {
  const [remaining, setRemaining] = useState(seconds);
  const expiredRef = useRef(false);

  useEffect(() => {
    setRemaining(seconds);
    expiredRef.current = false;
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    if (remaining <= 0) {
      if (!expiredRef.current) {
        expiredRef.current = true;
        onExpire && onExpire();
      }
      return;
    }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining, running, onExpire]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const low = remaining <= 15;

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-sm font-bold ${
        low ? 'border-bad/40 bg-bad/10 text-bad' : 'border-line bg-surface text-ink'
      }`}
    >
      <Icon name="clock" size={14} />
      {mins}:{secs.toString().padStart(2, '0')}
    </div>
  );
}
