/**
 * Thin wrapper around the Gemini REST API (no extra package needed).
 * Every caller must handle errors and fall back to a non-AI path.
 */
const DEFAULT_MODEL = 'gemini-3.7-flash';

const aiEnabled = () => Boolean(process.env.GEMINI_API_KEY);

async function callGemini({ system, prompt, json = true, temperature = 0.3, timeoutMs = 20000 }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}) }
      }),
      signal: controller.signal
    });

    if (!res.ok) throw new Error(`Gemini API returned ${res.status}`);

    const data = await res.json();
    const text = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    if (!json) return text.trim();
    return JSON.parse(text.replace(/```json|```/g, '').trim());
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { callGemini, aiEnabled };
