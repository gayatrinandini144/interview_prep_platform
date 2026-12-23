import React from 'react';
import { analyzeDelivery } from '../lib/delivery';

/** Live words / filler words / speaking-time chips under an answer box. */
export default function DeliveryStats({ text }) {
  const { words, fillers, seconds } = analyzeDelivery(text);
  if (!words) return null;
  return (
    <div className="flex flex-wrap gap-2">
      <span className="chip">{words} words</span>
      <span className="chip">~{seconds}s spoken</span>
      <span className={`chip ${fillers > 2 ? '!border-warn/40 !text-warn' : ''}`}>
        {fillers} filler word{fillers === 1 ? '' : 's'}
      </span>
    </div>
  );
}
