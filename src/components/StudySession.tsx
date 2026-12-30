import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Grid2X2,
  Pause,
  Play,
  X,
  XCircle,
} from 'lucide-react';
import { ActiveSession, Question, SessionSummary } from '../types';
import { getExplanationText } from '../services/spacedRepetition';
import { formatEnunciadoWithOrigin } from '../services/internalSources';
import { playFeedbackFeedback } from '../services/preferences';
import { BrandLogo } from './BrandLogo';

interface StudySessionProps {
  session: ActiveSession;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  onRecordAnswer: (question: Question, isCorrect: boolean, isReviewMode: boolean) => void;
  onFinish: (summary: SessionSummary) => void;
  onExit: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export const StudySession: React.FC<StudySessionProps> = ({
  session,
  soundEnabled = true,
  vibrationEnabled = true,
  onRecordAnswer,
  onFinish,
  onExit,
}) => {
  const isMock = session.mode === 'mock';
  const total = session.questions.length;

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [verified, setVerified] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [showOverview, setShowOverview] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const recordedSet = useRef<Set<string>>(new Set());

  const currentQuestion = session.questions[index];

  const remainingSeconds = useMemo(() => {
    if (!session.timeLimitSeconds) return null;
    return Math.max(0, session.timeLimitSeconds - elapsedSeconds);
  }, [session.timeLimitSeconds, elapsedSeconds]);

  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [paused]);

  const finishSession = (finalAnswers: Record<string, number>) => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    const wrongQuestions: Question[] = [];
    const bySubject: Record<string, { total: number; correct: number }> = {};

    for (const q of session.questions) {
      if (!bySubject[q.materia]) bySubject[q.materia] = { total: 0, correct: 0 };
      bySubject[q.materia].total += 1;

      const userChoice = finalAnswers[q.id];
      if (typeof userChoice !== 'number') {
        skipped += 1;
        wrongQuestions.push(q);
      } else if (userChoice === q.respostaCorreta) {
        correct += 1;
        bySubject[q.materia].correct += 1;
        if (isMock && !recordedSet.current.has(q.id)) {
          recordedSet.current.add(q.id);
          onRecordAnswer(q, true, false);
        }
      } else {
        wrong += 1;
        wrongQuestions.push(q);
        if (isMock && !recordedSet.current.has(q.id)) {
          recordedSet.current.add(q.id);
          onRecordAnswer(q, false, false);
        }
      }
    }

    const weakSubjects = Object.entries(bySubject)
      .map(([materia, st]) => ({
        materia,
        total: st.total,
        wrong: st.total - st.correct,
      }))
      .filter((s) => s.wrong > 0)
      .sort((a, b) => b.wrong - a.wrong);

    const xpEarned = correct * 15 + (session.mode === 'lesson' ? 25 : 10);

    onFinish({
      mode: session.mode,
      title: session.title,
      nodeId: session.nodeId,
      total,
      correct,
      wrong,
      skipped,
      durationSeconds: elapsedSeconds,
      xpEarned,
      wrongQuestions,
      weakSubjects,
      bySubject,
      answers: finalAnswers,
      questions: session.questions,
    });
  };

  useEffect(() => {
    if (isMock && remainingSeconds === 0 && (session.timeLimitSeconds || 0) > 0) {
      finishSession(answers);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds, isMock]);

  if (!currentQuestion) return null;

  const progressPct = Math.round(((index + 1) / total) * 100);
  const currentSavedChoice = answers[currentQuestion.id];
  const displayChoice = isMock
    ? typeof currentSavedChoice === 'number'
      ? currentSavedChoice
      : selected
    : selected;
  const isCorrect = verified && selected === currentQuestion.respostaCorreta;
  const validImages = (currentQuestion.imagens || []).filter(
    (url) => url && !url.includes('broken-image') && !brokenImages[url]
  );

  const handleSelectOption = (optIdx: number) => {
    if (!isMock && verified) return;
    setSelected(optIdx);
    if (isMock) {
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIdx }));
    }
  };

  const handleVerify = () => {
    if (selected === null || verified) return;
    setVerified(true);
    const nextAnswers = { ...answers, [currentQuestion.id]: selected };
    setAnswers(nextAnswers);
    if (!recordedSet.current.has(currentQuestion.id)) {
      recordedSet.current.add(currentQuestion.id);
      const isRight = selected === currentQuestion.respostaCorreta;
      playFeedbackFeedback(isRight, soundEnabled, vibrationEnabled);
      onRecordAnswer(currentQuestion, isRight, session.mode === 'review');
    }
  };

  const handleNext = () => {
    if (index + 1 >= total) {
      if (isMock) {
        setShowOverview(true);
      } else {
        finishSession(answers);
      }
      return;
    }
    const nextIdx = index + 1;
    setIndex(nextIdx);
    const nextQ = session.questions[nextIdx];
    setSelected(isMock && typeof answers[nextQ.id] === 'number' ? answers[nextQ.id] : null);
    setVerified(false);
  };

  const handleSkip = () => {
    if (index + 1 >= total) {
      if (isMock) setShowOverview(true);
      else finishSession(answers);
      return;
    }
    const nextIdx = index + 1;
    setIndex(nextIdx);
    setSelected(null);
    setVerified(false);
  };

  const toggleFlag = () => {
    setFlagged((prev) => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }));
  };

  const jumpToQuestion = (targetIdx: number) => {
    setIndex(targetIdx);
    const q = session.questions[targetIdx];
    setSelected(typeof answers[q.id] === 'number' ? answers[q.id] : null);
    setVerified(false);
    setShowOverview(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F6FA] dark:bg-[#050507] text-zinc-900 dark:text-[#F5F5F7] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#F6F6FA]/95 dark:bg-[#050507]/95 backdrop-blur-md border-b border-zinc-200/70 dark:border-white/[0.06] pt-safe">
        <div className="max-w-2xl mx-auto px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExit}
              aria-label="Sair"
              className="w-10 h-10 rounded-full bg-white dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>

            <BrandLogo size="sm" />

            <div className="flex items-center gap-2 shrink-0">
              {isMock && remainingSeconds !== null ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? 'Retomar' : 'Pausar'}
                    className="h-10 px-3 rounded-full bg-white dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums"
                  >
                    {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span className={remainingSeconds < 120 ? 'text-rose-500' : ''}>
                      {formatTime(remainingSeconds)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowOverview(true)}
                    aria-label="Ver mapa de respostas"
                    className="w-10 h-10 rounded-full bg-white dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 flex items-center justify-center"
                  >
                    <Grid2X2 className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={toggleFlag}
                  aria-label="Marcar questão"
                  className={`w-10 h-10 rounded-full border flex items-center justify-center transition ${
                    flagged[currentQuestion.id]
                      ? 'bg-violet-600/20 border-violet-500 text-violet-500'
                      : 'bg-white dark:bg-[#14141C] border-zinc-200 dark:border-white/10 text-zinc-500 dark:text-zinc-300'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${flagged[currentQuestion.id] ? 'fill-violet-500' : ''}`} />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              <span>
                Questão {index + 1} de {total}
              </span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Main Question Body */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 pb-40 space-y-5">
        {/* Subject / Topic + Flag */}
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="truncate font-medium">
            {currentQuestion.materia} · {currentQuestion.assunto}
          </div>
          {isMock && (
            <button
              type="button"
              onClick={toggleFlag}
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 font-medium ${
                flagged[currentQuestion.id]
                  ? 'text-violet-600 dark:text-violet-400'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${flagged[currentQuestion.id] ? 'fill-violet-500' : ''}`} />
              {flagged[currentQuestion.id] ? 'Marcada' : 'Marcar'}
            </button>
          )}
        </div>

        {/* Support text when available */}
        {currentQuestion.textoApoio && currentQuestion.textoApoio.trim().length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300 whitespace-pre-line">
            {currentQuestion.textoApoio}
          </div>
        )}

        {/* Question images (silently hidden on failure — zero broken icons!) */}
        {validImages.length > 0 && (
          <div className="space-y-3">
            {validImages.map((url) => (
              <div
                key={url}
                className="rounded-2xl overflow-hidden bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08]"
              >
                <img
                  src={url}
                  alt="Imagem de apoio da questão"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto max-h-[360px] object-contain mx-auto"
                  onError={() =>
                    setBrokenImages((prev) => ({
                      ...prev,
                      [url]: true,
                    }))
                  }
                />
              </div>
            ))}
          </div>
        )}

        {/* Question prompt with origin in parentheses at the end */}
        <h2 className="font-display text-lg sm:text-[21px] font-bold leading-snug text-zinc-900 dark:text-white">
          {formatEnunciadoWithOrigin(currentQuestion)}
        </h2>

        {/* Alternatives (A-E or Certo/Errado) */}
        <div className="space-y-2.5 pt-1">
          {currentQuestion.alternativas.map((alt, optIdx) => {
            const isSelected = displayChoice === optIdx;
            const isRightAlt = optIdx === currentQuestion.respostaCorreta;
            const label =
              currentQuestion.alternativas.length === 2
                ? optIdx === 0
                  ? 'C'
                  : 'E'
                : LETTERS[optIdx] || String(optIdx + 1);

            let cardStyle =
              'bg-white dark:bg-[#0F0F15] border-zinc-200 dark:border-white/[0.09] text-zinc-800 dark:text-zinc-100 hover:border-violet-400/60';
            let badgeStyle =
              'bg-zinc-100 dark:bg-white/[0.06] border-zinc-300 dark:border-white/20 text-zinc-700 dark:text-zinc-200';

            if (!isMock && verified) {
              if (isRightAlt) {
                cardStyle =
                  'bg-emerald-500/12 border-emerald-500 text-emerald-900 dark:text-emerald-100';
                badgeStyle = 'bg-emerald-600 border-emerald-500 text-white';
              } else if (isSelected && !isRightAlt) {
                cardStyle = 'bg-rose-500/12 border-rose-500 text-rose-900 dark:text-rose-100';
                badgeStyle = 'bg-rose-600 border-rose-500 text-white';
              } else {
                cardStyle =
                  'bg-white/50 dark:bg-[#0F0F15]/50 border-zinc-200/60 dark:border-white/[0.04] opacity-55';
              }
            } else if (isSelected) {
              cardStyle =
                'bg-violet-600/12 dark:bg-violet-500/[0.18] border-violet-500 text-zinc-900 dark:text-white';
              badgeStyle = 'bg-violet-600 border-violet-500 text-white';
            }

            return (
              <button
                key={optIdx}
                type="button"
                disabled={!isMock && verified}
                onClick={() => handleSelectOption(optIdx)}
                className={`w-full min-h-[60px] rounded-2xl border px-4 py-3.5 flex items-center gap-3.5 text-left transition-all duration-150 active:scale-[0.99] ${cardStyle}`}
              >
                <span
                  className={`w-9 h-9 rounded-full border font-mono text-sm font-bold flex items-center justify-center shrink-0 transition ${badgeStyle}`}
                >
                  {label}
                </span>
                <span className="text-[15px] leading-snug flex-1">{alt}</span>
              </button>
            );
          })}
        </div>

        {/* Immediate feedback panel */}
        {!isMock && verified && (
          <div
            className={`rounded-2xl border p-4 space-y-2 ${
              isCorrect
                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-900 dark:text-emerald-100'
                : 'bg-rose-500/10 border-rose-500/40 text-rose-900 dark:text-rose-100'
            }`}
          >
            <div className="flex items-center gap-2 font-display font-bold text-sm">
              {isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  <span>Resposta correta</span>
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  <span>
                    Resposta incorreta — adicionada à revisão
                  </span>
                </>
              )}
            </div>
            <p className="text-sm leading-relaxed opacity-90">
              {getExplanationText(currentQuestion)}
            </p>
          </div>
        )}
      </main>

      {/* Bottom Sticky Action Area */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-[#F6F6FA] via-[#F6F6FA] dark:from-[#050507] dark:via-[#050507] to-transparent pt-6 pb-safe px-4">
        <div className="max-w-2xl mx-auto space-y-2">
          {!isMock ? (
            verified ? (
              <button
                type="button"
                onClick={handleNext}
                className="cta-wave-bg w-full min-h-[54px] rounded-2xl text-white font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition"
              >
                <span>{index + 1 >= total ? 'Ver resultado' : 'Continuar'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={selected === null}
                  onClick={handleVerify}
                  className="cta-wave-bg w-full min-h-[54px] rounded-2xl text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.99] transition"
                >
                  <span>Verificar</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  className="w-full py-2 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition"
                >
                  Pular questão
                </button>
              </>
            )
          ) : (
            <div className="flex items-center gap-2.5">
              {index > 0 && (
                <button
                  type="button"
                  onClick={() => jumpToQuestion(index - 1)}
                  className="min-h-[52px] px-5 rounded-2xl bg-zinc-200 dark:bg-white/10 font-semibold text-sm"
                >
                  Anterior
                </button>
              )}
              <button
                type="button"
                onClick={handleNext}
                className="cta-wave-bg flex-1 min-h-[52px] rounded-2xl text-white font-semibold flex items-center justify-center gap-2"
              >
                <span>{index + 1 >= total ? 'Revisar e entregar' : 'Próxima questão'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Pause Overlay for Mock Exam */}
      {paused && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111117] border border-zinc-200 dark:border-white/10 p-6 text-center space-y-4">
            <Clock className="w-10 h-10 text-violet-500 mx-auto" />
            <h2 className="font-display text-xl font-bold">Simulado pausado</h2>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="cta-wave-bg w-full min-h-[50px] rounded-2xl text-white font-semibold"
            >
              Retomar prova
            </button>
          </div>
        </div>
      )}

      {/* Mock Exam Answer Overview Modal */}
      {showOverview && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111117] border border-zinc-200 dark:border-white/10 p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Folha de respostas</h2>
              <button
                type="button"
                onClick={() => setShowOverview(false)}
                className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {session.questions.map((q, idx) => {
                const answered = typeof answers[q.id] === 'number';
                const isFlagged = Boolean(flagged[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => jumpToQuestion(idx)}
                    className={`min-h-[44px] rounded-xl font-mono text-sm font-bold border tabular-nums transition ${
                      isFlagged
                        ? 'bg-amber-500/20 border-amber-500 text-amber-600 dark:text-amber-300'
                        : answered
                        ? 'bg-violet-600 text-white border-violet-500'
                        : 'bg-zinc-100 dark:bg-white/[0.06] border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {Object.keys(answers).length} de {total} respondidas ·{' '}
              {Object.values(flagged).filter(Boolean).length} marcadas
            </div>

            <button
              type="button"
              onClick={() => {
                setShowOverview(false);
                finishSession(answers);
              }}
              className="cta-wave-bg w-full min-h-[52px] rounded-2xl text-white font-semibold"
            >
              Entregar simulado
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
