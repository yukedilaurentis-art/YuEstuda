import React from 'react';
import { Bell, ChevronRight, Flame, Play, RefreshCw, Zap } from 'lucide-react';
import { AppState } from '../types';
import { GOALS } from '../data/constants';
import { BrandLogo } from './BrandLogo';
import { ProgressRing } from './ProgressRing';
import { NodeStatusInfo, TrailPath } from './TrailPath';

interface HomeViewProps {
  state: AppState;
  trailNodes: NodeStatusInfo[];
  dueReviewsCount: number;
  isOnline: boolean;
  onContinueStudy: () => void;
  onSelectNode: (info: NodeStatusInfo) => void;
  onOpenTrail: () => void;
  onOpenReview: () => void;
  onOpenQuestions: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  state,
  trailNodes,
  dueReviewsCount,
  isOnline,
  onContinueStudy,
  onSelectNode,
  onOpenTrail,
  onOpenReview,
  onOpenQuestions,
}) => {
  const goalInfo = GOALS.find((g) => g.id === state.profile.goal) || GOALS[0];
  const dailyTarget = state.profile.dailyQuestionsGoal || 10;
  const pct = Math.min(100, Math.round((state.todayAnswered / dailyTarget) * 100));
  const remaining = Math.max(0, dailyTarget - state.todayAnswered);
  const currentNode =
    trailNodes.find((n) => n.status === 'current') ||
    trailNodes.find((n) => n.status !== 'completed' && n.status !== 'locked') ||
    trailNodes[0];

  const todayAcc =
    state.todayAnswered > 0 ? Math.round((state.todayCorrect / state.todayAnswered) * 100) : 0;

  return (
    <div className="space-y-6 pb-28">
      {/* Compact top bar — brand wordmark with zero description under it */}
      <header className="flex items-center justify-between gap-4 pt-safe">
        <BrandLogo size="md" />
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-10 px-3 rounded-full bg-white dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-orange-500 fill-orange-500/30" />
            <span className="font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-white">
              {state.streak}
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">dias</span>
          </div>
          <button
            type="button"
            onClick={onOpenReview}
            aria-label="Revisões vencendo hoje"
            className="relative w-10 h-10 rounded-full bg-white dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:border-violet-500/50 transition"
          >
            <Bell className="w-4 h-4" />
            {dueReviewsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-violet-600 text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                {dueReviewsCount > 99 ? '99+' : dueReviewsCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Greeting — strictly clean, no descriptive subline */}
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 dark:text-white truncate">
          Olá, {state.profile.name || 'Estudante'}
        </h1>
        {!isOnline && (
          <span className="text-xs font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap">
            Modo offline
          </span>
        )}
      </div>

      {/* Desktop 2-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-4">
          {/* Daily Goal Card */}
          <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-4">
            <div className="flex items-center gap-4">
              <ProgressRing value={pct} size={88} strokeWidth={8} centerBottom="hoje" />
              <div className="flex-1 min-w-0">
                <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
                  Meta diária
                </h2>
                <div className="text-sm text-zinc-600 dark:text-zinc-300 mt-0.5 tabular-nums">
                  <strong className="text-zinc-900 dark:text-white">{state.todayAnswered}</strong> de{' '}
                  {dailyTarget} questões
                </div>
                <div className="h-2 w-full rounded-full bg-zinc-200 dark:bg-white/10 overflow-hidden mt-2.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-2 tabular-nums">
                  {remaining > 0 ? `Faltam ${remaining} questões` : 'Meta concluída'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-zinc-200/70 dark:border-white/[0.07]">
              <div>
                <div className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
                  {state.todayCorrect}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  Acertos ({todayAcc}%)
                </div>
              </div>
              <div>
                <div className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
                  {dueReviewsCount}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Revisões hoje</div>
              </div>
              <div>
                <div className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
                  {state.xp}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Experiência</div>
              </div>
            </div>
          </section>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={onContinueStudy}
            className="cta-wave-bg w-full min-h-[76px] rounded-3xl px-5 py-4 flex items-center gap-4 text-left text-white active:scale-[0.99] transition"
          >
            <div className="w-12 h-12 rounded-full bg-white text-violet-700 flex items-center justify-center shrink-0 shadow-sm">
              <Play className="w-5 h-5 fill-violet-700 ml-0.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-lg font-bold leading-tight">
                Continuar estudando
              </div>
              {currentNode && (
                <div className="text-sm text-violet-100/90 truncate mt-0.5">
                  {currentNode.node.materia} · {currentNode.node.shortTitle}
                </div>
              )}
            </div>
            <ChevronRight className="w-5 h-5 text-white/80 shrink-0" />
          </button>

          {/* Quick action rows */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onOpenReview}
              className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 text-left hover:border-violet-500/40 transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between text-violet-600 dark:text-violet-400 mb-2">
                <RefreshCw className="w-5 h-5" />
                <span className="font-mono text-sm font-bold tabular-nums">{dueReviewsCount}</span>
              </div>
              <div className="font-display font-semibold text-sm text-zinc-900 dark:text-white">
                Revisar erros
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenQuestions}
              className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 text-left hover:border-[var(--accent)]/50 transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between mb-2" style={{ color: 'var(--accent)' }}>
                <Zap className="w-5 h-5" />
              </div>
              <div className="font-display font-semibold text-sm text-zinc-900 dark:text-white">
                Treino rápido
              </div>
            </button>
          </div>
        </div>

        {/* Trail Preview */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-white truncate">
                Trilha {goalInfo.label}
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenTrail}
              className="text-sm font-medium text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Ver tudo
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <TrailPath nodes={trailNodes} onSelectNode={onSelectNode} compact />
        </section>
      </div>
    </div>
  );
};
