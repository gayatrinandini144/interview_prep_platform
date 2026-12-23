// Text-to-speech helpers (browser built-in, no key needed)
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text, onEnd) {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.97;
  u.onend = () => onEnd && onEnd();
  u.onerror = () => onEnd && onEnd();
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}
