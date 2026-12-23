// Quick, client-side delivery stats for a typed or spoken answer.
const FILLERS = /\b(um+|uh+|umm+|basically|actually|literally|you know|kind of|sort of)\b/gi;

export function analyzeDelivery(text) {
  const clean = (text || '').trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const fillers = (clean.match(FILLERS) || []).length;
  const seconds = Math.round((words / 130) * 60); // about 130 spoken words per minute
  return { words, fillers, seconds };
}
