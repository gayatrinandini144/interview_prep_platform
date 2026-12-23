import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

/** Browser-native speech-to-text (Web Speech API). Works best in Chrome/Edge. */
export default function VoiceInput({ onTranscript, disabled }) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef(null);
  const handlerRef = useRef(onTranscript);
  handlerRef.current = onTranscript;

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript + ' ';
      }
      if (finalText) handlerRef.current(finalText);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;

    return () => {
      try { recognition.stop(); } catch (e) { /* already stopped */ }
    };
  }, []);

  function toggle() {
    const rec = recognitionRef.current;
    if (!rec) return;
    if (listening) {
      rec.stop();
      setListening(false);
    } else {
      try { rec.start(); setListening(true); } catch (e) { /* already started */ }
    }
  }

  if (!supported) {
    return <span className="text-xs text-muted">Voice input needs Chrome or Edge.</span>;
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={disabled}
      className={`btn ${listening ? 'bg-bad text-white animate-pulse' : 'btn-ghost'} !py-2`}
    >
      <Icon name="mic" size={16} />
      {listening ? 'Listening… tap to stop' : 'Speak'}
    </button>
  );
}
