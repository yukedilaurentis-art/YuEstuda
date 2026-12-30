import React, { useMemo } from 'react';
import {
  ChevronRight,
  Flame,
  Layers,
  Play,
  RefreshCw,
} from 'lucide-react';
import { AppState, Question, QuestionRecord } from '../types';
import { getDueReviews, getNextIntervalLabel } from '../services/spacedRepetition';
import { ProgressRing } from './ProgressRing';

interface ReviewViewProps {
  state: AppState;
  allQuestions: Question[];
  onStartReview: (questions: Question[], title: string) => void;
}

export const ReviewView: React.FC<ReviewViewProps> = ({ state, allQuestions, onStartReview }) => {
  const queue = useMemo(
    () => getDueReviews(allQuestions, state.records),
    [allQuestions, state.records]
  );

  const dueItems = queue.filter((i) => i.isDue);
  const dueCount = dueItems.length;
  const estMinutes = Math.max(1, Math.round(dueCount * 0.6));

  const masteryBySubject = useMemo(() => {
    const map: Record<string, { materia: string; wrong: number; total: number; correct: number; due: number }> = {};
    for (const r of Object.values(state.records) as QuestionRecord[]) {
      const m = r.materia || 'Geral';
      if (!map[m]) map[m] = { materia: m, wrong: 0, total: 0, correct: 0, due: 0 };
      map[m].total += r.tentativas;
      map[m].correct += r.acertos;
      map[m].wrong += r.erros;
      if (new Date(r.proximaRevisao).getTime() <= Date.now()) {
        map[m].due += 1;
      }
    }
    return Object.values(map).sort((a, b) => b.due - a.due || b.wrong - a.wrong);
  }, [state.records]);

  const retentionPct = useMemo(() => {
    const total = state.totalAnswered;
    if (total === 0) return 0;
    return Math.round((state.totalCorrect / total) * 100);
  }, [state.totalAnswered, state.totalCorrect]);

  const weeklyProgress = useMemo(() => {
    const denom = dueCount + state.reviewsCompletedToday;
    if (denom === 0) return 100;
    return Math.round((state.reviewsCompletedToday / denom) * 100);
  }, [dueCount, state.reviewsCompletedToday]);

  const handleReviewAll = () => {
    const target = (dueItems.length > 0 ? dueItems : queue).slice(0, 15).map((i) => i.question);
    if (target.length === 0) return;
    onStartReview(target, 'Revisão espaçada');
  };

  const handleReviewSubject = (materia: string) => {
    const target = queue
      .filter((i) => i.question.materia === materia)
      .slice(0, 15)
      .map((i) => i.question);
    if (target.length === 0) return;
    onStartReview(target, `Revisão · ${materia}`);
  };

  return (
    <div className="space-y-6 pb-28">
      <header className="pt-safe flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Revisão
        </h1>
        <div className="h-9 px-3 rounded-full bg-white dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 flex items-center gap-1.5">
          <Flame className="w-4 h-4 text-orange-500 fill-orange-500/30" />
          <span className="font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-white">
            {state.streak}
          </span>
        </div>
      </header>

      {/* Main spaced repetition summary card */}
      <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-5 relative overflow-hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-medium text-violet-600 dark:text-violet-400 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Repetição espaçada</span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-5xl font-bold tracking-tight text-zinc-900 dark:text-white tabular-nums">
                {dueCount}
              </span>
              <span className="text-base text-zinc-600 dark:text-zinc-300 font-medium leading-tight">
                {dueCount === 1 ? 'questão vencendo' : 'questões para revisar'}
              </span>
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
              {dueCount > 0 ? `~ ${estMinutes} min estimados` : 'Tudo em dia hoje'}
            </div>
          </div>

          <ProgressRing
            value={queue.length === 0 ? 100 : weeklyProgress}
            size={84}
            strokeWidth={7}
            icon={<Layers className="w-7 h-7 text-violet-600 dark:text-violet-400" />}
          />
        </div>

        <button
          type="button"
          disabled={queue.length === 0}
          onClick={handleReviewAll}
          className="cta-wave-bg w-full min-h-[54px] rounded-2xl text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-40 active:scale-[0.99] transition"
        >
          <Play className="w-4 h-4 fill-white" />
          <span>{dueCount > 0 ? 'Revisar agora' : 'Praticar erros salvos'}</span>
        </button>

        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-zinc-200/70 dark:border-white/[0.07]">
          <div>
            <div className="font-mono text-base font-bold text-zinc-900 dark:text-white tabular-nums">
              {state.reviewsCompletedToday}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">Revisadas hoje</div>
          </div>
          <div>
            <div className="font-mono text-base font-bold text-zinc-900 dark:text-white tabular-nums">
              {retentionPct}%
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">Taxa geral</div>
          </div>
          <div>
            <div className="font-mono text-base font-bold text-zinc-900 dark:text-white tabular-nums">
              {Object.keys(state.records).length}
            </div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">Monitoradas</div>
          </div>
        </div>
      </section>

      {/* Errors grouped by subject */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
          Questões erradas por matéria
        </h2>

        {masteryBySubject.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Sem erros registrados ainda.
          </div>
        ) : (
          <div className="space-y-2.5">
            {masteryBySubject.filter((m) => m.wrong > 0 || m.due > 0).map((item) => {
              const count = queue.filter((q) => q.question.materia === item.materia).length;
              return (
                <button
                  key={item.materia}
                  type="button"
                  disabled={count === 0}
                  onClick={() => handleReviewSubject(item.materia)}
                  className="w-full rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 flex items-center justify-between gap-3 text-left hover:border-violet-500/40 disabled:opacity-50 transition active:scale-[0.99]"
                >
                  <div className="min-w-0">
                    <div className="font-display font-semibold text-[15px] text-zinc-900 dark:text-white truncate">
                      {item.materia}
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                      {item.wrong} {item.wrong === 1 ? 'erro' : 'erros'} · {item.due} vencidas
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-sm font-bold text-violet-600 dark:text-violet-400 tabular-nums">
                      {count}
                    </span>
                    <ChevronRight className="w-4 h-4 text-zinc-400" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Mastery per subject */}
      {masteryBySubject.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
            Seu domínio por matéria
          </h2>
          <div className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-4">
            {masteryBySubject.map((item) => {
              const pct = item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0;
              const status =
                pct >= 75 ? 'Muito bom' : pct >= 55 ? 'Em evolução' : 'Precisa de atenção';
              return (
                <div key={item.materia} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-zinc-900 dark:text-white truncate">
                      {item.materia}
                    </span>
                    <span className="font-mono font-bold text-zinc-900 dark:text-white tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        pct >= 75
                          ? 'bg-emerald-500'
                          : pct >= 55
                          ? 'bg-gradient-to-r from-violet-500 to-purple-400'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span>{status}</span>
                    <span>
                      {item.correct}/{item.total} acertos
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Upcoming queue preview */}
      {queue.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
            Próximas na fila
          </h2>
          <div className="space-y-2">
            {queue.slice(0, 6).map(({ question, record, isDue }) => (
              <button
                key={question.id}
                type="button"
                onClick={() => onStartReview([question], `Revisão · ${question.assunto}`)}
                className="w-full rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 text-left hover:border-violet-500/40 transition"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="truncate">
                    {question.materia} · {question.origem}
                  </span>
                  <span
                    className={`whitespace-nowrap font-medium ${
                      isDue ? 'text-amber-600 dark:text-amber-400' : 'text-violet-600 dark:text-violet-400'
                    }`}
                  >
                    {isDue ? 'Vencida' : getNextIntervalLabel(record.nivelRevisao)}
                  </span>
                </div>
                <div className="text-sm text-zinc-900 dark:text-zinc-100 mt-1 line-clamp-2">
                  {question.enunciado}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
