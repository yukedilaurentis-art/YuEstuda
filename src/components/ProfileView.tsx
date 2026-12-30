import React from 'react';
import {
  ChevronRight,
  ClipboardCheck,
  Flame,
  Settings,
  Target,
  Trophy,
} from 'lucide-react';
import { ACHIEVEMENTS, GOALS } from '../data/constants';
import { AppState } from '../types';

interface ProfileViewProps {
  state: AppState;
  onOpenSettings: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ state, onOpenSettings }) => {
  const goalLabel = GOALS.find((g) => g.id === state.profile.goal)?.label || state.profile.goal;
  const accuracy =
    state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;
  const unlockedCount = ACHIEVEMENTS.filter(
    (ach) => state.achievementIds.includes(ach.id) || ach.check(state)
  ).length;

  return (
    <div className="space-y-6 pb-28 max-w-xl mx-auto">
      <header className="pt-safe">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Perfil
        </h1>
      </header>

      {/* Avatar + Name + Goal */}
      <section className="flex flex-col items-center text-center pt-2 space-y-3">
        <div
          className="w-28 h-28 rounded-full p-1"
          style={{
            background:
              'linear-gradient(135deg, var(--accent-grad-start), var(--accent-grad-end))',
            boxShadow: '0 0 32px var(--accent-glow)',
          }}
        >
          <div className="w-full h-full rounded-full overflow-hidden bg-[#12121A] flex items-center justify-center">
            {state.profile.photoDataUrl ? (
              <img
                src={state.profile.photoDataUrl}
                alt={state.profile.name || 'Foto de perfil'}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-display text-4xl font-bold text-white">
                {(state.profile.name || 'E').charAt(0).toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <h2 className="font-display text-2xl font-bold text-zinc-900 dark:text-white truncate max-w-full">
          {state.profile.name || 'Estudante'}
        </h2>

        <div className="inline-flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
          <Target className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <span>Objetivo · {goalLabel}</span>
        </div>
      </section>

      {/* 4 compact stat cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 flex flex-col items-center text-center gap-1">
          <Flame className="w-6 h-6 text-orange-500 mb-0.5" />
          <span className="font-display text-2xl font-bold text-zinc-900 dark:text-white tabular-nums">
            {state.streak}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Sequência dias</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 flex flex-col items-center text-center gap-1">
          <ClipboardCheck className="w-6 h-6 mb-0.5" style={{ color: 'var(--accent)' }} />
          <span className="font-display text-2xl font-bold text-zinc-900 dark:text-white tabular-nums">
            {state.totalAnswered.toLocaleString('pt-BR')}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Questões</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 flex flex-col items-center text-center gap-1">
          <Target className="w-6 h-6 mb-0.5" style={{ color: 'var(--accent)' }} />
          <span className="font-display text-2xl font-bold text-zinc-900 dark:text-white tabular-nums">
            {accuracy}%
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Precisão</span>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-4 flex flex-col items-center text-center gap-1">
          <Trophy className="w-6 h-6 mb-0.5" style={{ color: 'var(--accent)' }} />
          <span className="font-display text-2xl font-bold text-zinc-900 dark:text-white tabular-nums">
            {unlockedCount}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Conquistas</span>
        </div>
      </section>

      {/* Single clean Configurações row opening dedicated screen */}
      <button
        type="button"
        onClick={onOpenSettings}
        className="w-full min-h-[64px] rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] px-4 py-3 flex items-center gap-3.5 text-left hover:border-[var(--accent)]/50 transition active:scale-[0.99]"
      >
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
        >
          <Settings className="w-5 h-5" />
        </div>
        <span className="font-display text-base font-semibold text-zinc-900 dark:text-white flex-1">
          Configurações
        </span>
        <ChevronRight className="w-5 h-5 text-zinc-400" />
      </button>
    </div>
  );
};
