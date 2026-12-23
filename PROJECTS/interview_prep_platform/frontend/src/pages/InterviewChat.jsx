import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import client from '../api/client';
import VoiceInput from '../components/VoiceInput';
import SpeakButton from '../components/SpeakButton';
import DeliveryStats from '../components/DeliveryStats';
import Icon from '../components/Icon';
import { beltFor } from '../lib/belts';
import { canSpeak, speak, stopSpeaking } from '../lib/speech';

function Avatar() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-[#8B5CF6] text-xs font-extrabold text-white">
      AI
    </span>
  );
}

export default function InterviewChat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [iv, setIv] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [autoRead, setAutoRead] = useState(false);
  const endRef = useRef(null);
  const spokenRef = useRef(0);

  useEffect(() => {
    client.get(`/interview/${id}`)
      .then(({ data }) => {
        if (data.interview.status === 'completed') navigate(`/results/${id}`, { replace: true });
        else { setIv(data.interview); spokenRef.current = data.interview.turns.length; }
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load this interview.'));
    return () => stopSpeaking();
  }, [id, navigate]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [iv?.turns?.length, sending]);

  // Optionally read new interviewer messages aloud
  useEffect(() => {
    if (!autoRead || !iv) return;
    const turns = iv.turns;
    if (turns.length > spokenRef.current) {
      const last = turns[turns.length - 1];
      spokenRef.current = turns.length;
      if (last.role === 'interviewer') speak(last.text);
    }
  }, [iv, autoRead]);

  async function send() {
    const answer = text.trim();
    if (!answer || sending || done) return;
    setError('');
    setSending(true);
    stopSpeaking();
    const before = iv;
    setIv({ ...iv, turns: [...iv.turns, { role: 'candidate', kind: 'pending', text: answer }] });
    setText('');
    try {
      const { data } = await client.post(`/interview/${id}/reply`, { answer });
      setIv(data.interview);
      if (data.done) setDone(true);
    } catch (err) {
      setIv(before);
      setText(answer);
      setError(err.response?.data?.message || 'Could not send your answer. Please try again.');
    } finally {
      setSending(false);
    }
  }

  async function endEarly() {
    if (!window.confirm('End the interview now? You will get a report for the questions you have answered.')) return;
    try {
      await client.post(`/interview/${id}/end`);
      navigate(`/results/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not end the interview.');
    }
  }

  if (error && !iv) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <p className="text-muted">{error}</p>
        <button onClick={() => navigate('/interview')} className="btn btn-primary mt-4">Back</button>
      </div>
    );
  }
  if (!iv) return <div className="py-20 text-center text-muted">Connecting to your interviewer…</div>;

  const progressLabel = done ? 'Interview complete' : `Round ${Math.min(iv.round + 1, iv.total)} of ${iv.total}${iv.stage === 'followup' ? ' · follow-up' : ''}`;

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">AI interview · {iv.technology}</p>
          <p className="mt-0.5 text-lg font-extrabold">{progressLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          {canSpeak() && (
            <button onClick={() => { setAutoRead((v) => !v); stopSpeaking(); }}
              className={`btn !py-2 ${autoRead ? 'btn-primary' : 'btn-ghost'}`} title="Read interviewer messages aloud">
              <Icon name="volume" size={15} /> Voice {autoRead ? 'on' : 'off'}
            </button>
          )}
          {!done && <button onClick={endEarly} className="btn btn-ghost !py-2">End</button>}
        </div>
      </div>

      <div className="mb-4 flex gap-1.5">
        {Array.from({ length: iv.total }).map((_, i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${done || i < iv.round ? 'bg-brand' : i === iv.round ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>

      <div className="card flex flex-col overflow-hidden">
        <div className="max-h-[56vh] min-h-[320px] space-y-4 overflow-y-auto p-5" aria-live="polite">
          {iv.turns.map((t, i) =>
            t.role === 'interviewer' ? (
              <div key={i} className="rise flex items-start gap-2.5">
                <Avatar />
                <div className="max-w-[85%]">
                  <div className="rounded-2xl rounded-tl-md bg-soft px-4 py-3 text-sm leading-relaxed">{t.text}</div>
                  <SpeakButton text={t.text} compact />
                </div>
              </div>
            ) : (
              <div key={i} className="rise flex flex-col items-end">
                <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-md bg-brand px-4 py-3 text-sm leading-relaxed text-on-brand ${t.kind === 'pending' ? 'opacity-70' : ''}`}>
                  {t.text}
                </div>
                {typeof t.score === 'number' && (
                  <span className="chip mt-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: beltFor(t.score).ring }} />
                    Scored {t.score} · {beltFor(t.score).short}
                  </span>
                )}
              </div>
            )
          )}
          {sending && (
            <div className="flex items-center gap-2.5">
              <Avatar />
              <div className="dot-blink flex gap-1 rounded-2xl bg-soft px-4 py-3.5">
                <span className="h-2 w-2 rounded-full bg-muted" /><span className="h-2 w-2 rounded-full bg-muted" /><span className="h-2 w-2 rounded-full bg-muted" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-line bg-surface p-4">
          {done ? (
            <button onClick={() => navigate(`/results/${id}`)} className="btn btn-accent btn-lg w-full">
              View my report <Icon name="arrow" size={18} />
            </button>
          ) : (
            <>
              {error && <p className="mb-2 rounded-lg bg-bad/10 px-3 py-2 text-sm font-semibold text-bad">{error}</p>}
              <textarea rows={3} className="field resize-none" value={text} disabled={sending}
                placeholder="Type your answer, or tap Speak. Ctrl+Enter sends."
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') send(); }} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <DeliveryStats text={text} />
                <div className="ml-auto flex items-center gap-2">
                  <VoiceInput disabled={sending} onTranscript={(t) => setText((prev) => (prev ? prev.trimEnd() + ' ' + t : t))} />
                  <button onClick={send} disabled={sending || !text.trim()} className="btn btn-primary !py-2">
                    <Icon name="send" size={15} /> Send
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
