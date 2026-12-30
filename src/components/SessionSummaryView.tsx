import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { SessionSummary } from '../types';
import { getExplanationText } from '../services/spacedRepetition';
import { formatOriginTag } from '../services/internalSources';

interface SessionSummaryViewProps {
  summary: SessionSummary;
  onBackToTrail: () => void;
  onReviewErrorsNow: (questions: SessionSummary['wrongQuestions']) => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${String(s).padStart(2, '0')}s` : `${s}s`;
}

export const SessionSummaryView: React.FC<SessionSummaryViewProps> = ({
  summary,
  onBackToTrail,
  onReviewErrorsNow,
}) => {
  const [showKey, setShowKey] = useState(summary.mode === 'mock');
  const accuracy =
    summary.total > 0 ? Math.round((summary.correct / summary.total) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#F6F6FA] dark:bg-[#050507] text-zinc-900 dark:text-[#F5F5F7] px-4 py-8 pb-20">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Hero Result Card */}
        <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-violet-600/20 text-violet-500 flex items-center justify-center mx-auto">
            <Trophy className="w-8 h-8" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              {summary.mode === 'mock' ? 'Simulado concluído' : 'Lição concluída'}
            </h1>
            <div className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              {summary.title}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-3 border-t border-zinc-200/70 dark:border-white/[0.07]">
            <div>
              <div className="font-mono text-xl font-bold text-emerald-500 tabular-nums">
                {summary.correct}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Acertos</div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-rose-500 tabular-nums">
                {summary.wrong + summary.skipped}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Erros</div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-zinc-900 dark:text-white tabular-nums">
                {formatDuration(summary.durationSeconds)}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Tempo</div>
            </div>
            <div>
              <div className="font-mono text-xl font-bold text-violet-500 tabular-nums">
                +{summary.xpEarned}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">XP</div>
            </div>
          </div>

          <div className="text-sm font-medium text-zinc-700 dark:text-zinc-300 tabular-nums">
            Aproveitamento geral: <strong>{accuracy}%</strong>
            {summary.unlockedNext && ' · Próxima lição liberada'}
          </div>
        </section>

        {/* Results by Subject */}
        <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-3">
          <h2 className="font-display font-bold text-base">Desempenho por matéria</h2>
          {Object.entries(summary.bySubject).map(([mat, st]) => {
            const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
            return (
              <div key={mat} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium truncate">{mat}</span>
                  <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                    {st.correct}/{st.total} ({pct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 70 ? 'bg-emerald-500' : pct >= 50 ? 'bg-violet-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        {/* Weak subjects */}
        {summary.weakSubjects.length > 0 && (
          <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-2">
            <h2 className="font-display font-bold text-base">Assuntos para revisar</h2>
            <div className="text-sm text-zinc-600 dark:text-zinc-300">
              {summary.weakSubjects.map((w) => `${w.materia} (${w.wrong} erro${w.wrong > 1 ? 's' : ''})`).join(' · ')}
            </div>
          </section>
        )}

        {/* Commented answer key toggle */}
        <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowKey((s) => !s)}
            className="w-full px-5 py-4 flex items-center justify-between font-display font-bold text-base"
          >
            <span>Gabarito comentado</span>
            {showKey ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>

          {showKey && (
            <div className="px-5 pb-5 space-y-3 border-t border-zinc-200/70 dark:border-white/[0.07] pt-4">
              {summary.questions.map((q, idx) => {
                const chosen = summary.answers[q.id];
                const ok = chosen === q.respostaCorreta;
                const rightLabel =
                  q.alternativas.length === 2
                    ? q.alternativas[q.respostaCorreta]
                    : `${LETTERS[q.respostaCorreta] || q.respostaCorreta + 1}`;
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-zinc-50 dark:bg-[#14141C] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-zinc-500 dark:text-zinc-400">
                        Q{idx + 1} · {formatOriginTag(q)}
                      </span>
                      {ok ? (
                        <span className="flex items-center gap-1 text-emerald-500 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Acertou
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-rose-500 font-semibold">
                          <XCircle className="w-3.5 h-3.5" /> Gabarito: {rightLabel}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-medium text-zinc-900 dark:text-white line-clamp-2">
                      {q.enunciado}
                    </div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {getExplanationText(q)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Actions */}
        <div className="space-y-2.5">
          {summary.wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => onReviewErrorsNow(summary.wrongQuestions)}
              className="cta-wave-bg w-full min-h-[54px] rounded-2xl text-white font-semibold flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Revisar erros agora ({summary.wrongQuestions.length})
            </button>
          )}
          <button
            type="button"
            onClick={onBackToTrail}
            className="w-full min-h-[54px] rounded-2xl bg-zinc-200 dark:bg-white/10 hover:bg-zinc-300 dark:hover:bg-white/15 text-zinc-900 dark:text-white font-semibold transition"
          >
            Voltar para a trilha
          </button>
        </div>
      </div>
    </div>
  );
};
