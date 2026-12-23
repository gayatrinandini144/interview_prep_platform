import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import client from '../api/client';
import Timer from '../components/Timer';
import VoiceInput from '../components/VoiceInput';
import SpeakButton from '../components/SpeakButton';
import DeliveryStats from '../components/DeliveryStats';
import ScoreGauge from '../components/ScoreGauge';
import { BeltChip, BeltLadder } from '../components/BeltChip';
import Icon from '../components/Icon';

const CATEGORY = {
  technical: { label: 'Technical', cls: 'bg-brand-soft text-brand' },
  hr: { label: 'HR', cls: 'bg-accent/15 text-accent' },
  coding: { label: 'Coding', cls: 'bg-good/15 text-good' },
  mcq: { label: 'MCQ', cls: 'bg-warn/15 text-warn' }
};

export default function Practice() {
  const { sessionId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const storeKey = `dojo:session:${sessionId}`;

  // Questions are kept in sessionStorage so a refresh does not lose the session
  const saved = useMemo(() => {
    try { return JSON.parse(sessionStorage.getItem(storeKey) || 'null'); } catch (e) { return null; }
  }, [storeKey]);
  const questions = saved?.questions || state?.questions || [];
  const mode = saved?.mode || state?.mode || 'practice';

  const [index, setIndex] = useState(Math.min(saved?.index || 0, Math.max(questions.length - 1, 0)));
  const [answerText, setAnswerText] = useState('');
  const [mcqChoice, setMcqChoice] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [showModel, setShowModel] = useState(false);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [finishing, setFinishing] = useState(false);

  const question = questions[index];
  const isLast = index === questions.length - 1;

  useEffect(() => {
    setStartedAt(Date.now());
    sessionStorage.setItem(storeKey, JSON.stringify({ questions, mode, index }));
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitAnswer = useCallback(async () => {
    if (submitting || feedback || !question) return;
    setSubmitting(true);
    const userAnswer = question.category === 'mcq' ? mcqChoice : answerText;
    try {
      const { data } = await client.post(`/sessions/${sessionId}/answer`, {
        questionId: question._id,
        userAnswer: userAnswer ?? '',
        timeTakenSeconds: Math.round((Date.now() - startedAt) / 1000)
      });
      setFeedback(data);
    } catch (err) {
      setFeedback({
        score: 0,
        feedback: err.response?.data?.message || 'Could not evaluate this answer.',
        suggestions: []
      });
    } finally {
      setSubmitting(false);
    }
  }, [submitting, feedback, question, mcqChoice, answerText, sessionId, startedAt]);

  async function handleNext() {
    if (isLast) {
      setFinishing(true);
      try { await client.post(`/sessions/${sessionId}/complete`); } finally {
        sessionStorage.removeItem(storeKey);
        navigate(`/results/${sessionId}`);
      }
      return;
    }
    setIndex((i) => i + 1);
    setAnswerText('');
    setMcqChoice(null);
    setFeedback(null);
    setShowModel(false);
  }

  if (!question) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <p className="text-muted">This session's questions are no longer available.</p>
        <button onClick={() => navigate('/setup')} className="btn btn-primary mt-4">Start a new session</button>
      </div>
    );
  }

  const cat = CATEGORY[question.category] || CATEGORY.technical;
  const canSubmit = question.category === 'mcq' ? mcqChoice !== null : answerText.trim().length > 0;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <span className="chip">{mode === 'mock' ? 'Mock interview' : 'Practice'}</span>
        <Timer key={index} seconds={mode === 'mock' ? 90 : 180} running={!feedback} onExpire={submitAnswer} />
      </div>

      <div className="mb-1.5 flex gap-1.5">
        {questions.map((_, i) => (
          <div key={i} className={`h-2 flex-1 rounded-full ${i < index ? 'bg-brand' : i === index ? 'bg-accent' : 'bg-line'}`} />
        ))}
      </div>
      <p className="mb-5 font-mono text-xs text-muted">Question {index + 1} of {questions.length}</p>

      <div className="card rise p-6 sm:p-8" key={index}>
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${cat.cls}`}>{cat.label}</span>
          <span className="eyebrow">{question.topic}</span>
          <span className="ml-auto"><SpeakButton text={question.text} label="Read question" /></span>
        </div>
        <h2 className="text-xl font-bold leading-snug sm:text-2xl">{question.text}</h2>

        {!feedback ? (
          <div className="mt-6">
            {question.category === 'mcq' ? (
              <div className="space-y-2.5">
                {question.options.map((opt, i) => (
                  <button key={i} onClick={() => setMcqChoice(i)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                      mcqChoice === i ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-soft'}`}>
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${mcqChoice === i ? 'bg-brand text-on-brand' : 'bg-soft text-muted'}`}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <textarea rows={7} className="field resize-none" value={answerText}
                  placeholder="Type your answer, or tap Speak. Ctrl+Enter submits."
                  onChange={(e) => setAnswerText(e.target.value)}
                  onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && canSubmit) submitAnswer(); }} />
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <DeliveryStats text={answerText} />
                  <VoiceInput onTranscript={(t) => setAnswerText((prev) => (prev ? prev.trimEnd() + ' ' + t : t))} />
                </div>
              </>
            )}
            <button onClick={submitAnswer} disabled={submitting || !canSubmit} className="btn btn-primary btn-lg mt-6 w-full">
              {submitting ? 'Judging your answer…' : 'Submit answer'}
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {question.category === 'mcq' && (
              <div className="space-y-2">
                {question.options.map((opt, i) => {
                  const correct = i === feedback.correctOptionIndex;
                  const wrongPick = i === mcqChoice && !correct;
                  return (
                    <div key={i} className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm font-medium ${
                      correct ? 'border-good bg-good/10' : wrongPick ? 'border-bad bg-bad/10' : 'border-line opacity-60'}`}>
                      <span className="font-mono text-xs font-bold">{String.fromCharCode(65 + i)}</span>
                      {opt}
                      {correct && <Icon name="check" size={16} className="ml-auto text-good" />}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex flex-col items-center gap-5 rounded-2xl border border-line bg-soft/50 p-5 sm:flex-row">
              <ScoreGauge score={feedback.score} size={116} />
              <div className="flex-1 text-center sm:text-left">
                <BeltChip score={feedback.score} />
                <p className="mt-2 font-semibold leading-snug">{feedback.feedback}</p>
                <div className="mt-3"><BeltLadder score={feedback.score} /></div>
              </div>
            </div>

            {feedback.suggestions?.length > 0 && (
              <div className="rounded-xl border border-warn/30 bg-warn/10 p-4">
                <p className="eyebrow !text-warn">How to level up</p>
                <ul className="mt-2 space-y-1.5 text-sm font-medium">
                  {feedback.suggestions.map((s, i) => <li key={i}>→ {s}</li>)}
                </ul>
              </div>
            )}

            {feedback.modelAnswer && (
              <div className="rounded-xl border border-line p-4">
                <button onClick={() => setShowModel((v) => !v)} className="flex w-full items-center justify-between text-sm font-bold">
                  <span className="flex items-center gap-2"><Icon name="eye" size={16} /> {showModel ? 'Hide' : 'Show'} model answer</span>
                </button>
                {showModel && <p className="mt-3 text-sm leading-relaxed text-muted">{feedback.modelAnswer}</p>}
              </div>
            )}

            {feedback.followUps?.length > 0 && (
              <div className="rounded-xl bg-brand-soft p-4">
                <p className="eyebrow !text-brand">Be ready for this follow-up</p>
                <p className="mt-1 text-sm font-semibold">{feedback.followUps[0]}</p>
              </div>
            )}

            <button onClick={handleNext} disabled={finishing} className="btn btn-accent btn-lg w-full">
              {finishing ? 'Wrapping up…' : isLast ? 'Finish and see my belt' : 'Next question'} <Icon name="arrow" size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
