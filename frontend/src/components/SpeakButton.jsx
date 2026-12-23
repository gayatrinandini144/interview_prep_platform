import React, { useEffect, useState } from 'react';
import Icon from './Icon';
import { canSpeak, speak, stopSpeaking } from '../lib/speech';

/** Reads text aloud (interviewer voice). */
export default function SpeakButton({ text, label = 'Read aloud', compact = false }) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  if (!canSpeak()) return null;

  function toggle() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speak(text, () => setSpeaking(false));
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      className={`inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-muted transition hover:text-brand ${
        compact ? 'p-1' : 'px-2 py-1 hover:bg-soft'
      } ${speaking ? 'text-brand' : ''}`}
    >
      <Icon name="volume" size={15} />
      {!compact && (speaking ? 'Stop' : label)}
    </button>
  );
}
