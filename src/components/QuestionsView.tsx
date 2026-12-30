import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronRight,
  FileClock,
  Loader2,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { SOURCE_NAMES, SourceName } from '../services/internalSources';

const SOURCES_STORAGE_KEY = 'yuestuda_selected_sources_v1';

function loadSavedSources(): SourceName[] {
  try {
    const raw = localStorage.getItem(SOURCES_STORAGE_KEY);
    if (!raw) return ['ENEM', 'Inéditas'];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ['ENEM', 'Inéditas'];
    const valid = parsed.filter((s): s is SourceName => SOURCE_NAMES.includes(s as SourceName));
    return valid.length > 0 ? valid : ['ENEM', 'Inéditas'];
  } catch {
    return ['ENEM', 'Inéditas'];
  }
}

interface QuestionsViewProps {
  availableSubjects: string[];
  isStarting: boolean;
  notice?: string;
  onStartQuickPractice: (sources: SourceName[], count: number, subjects: string[]) => void;
  onStartMock: (sources: SourceName[], count: number, minutes: number, subjects: string[]) => void;
}

export const QuestionsView: React.FC<QuestionsViewProps> = ({
  availableSubjects,
  isStarting,
  notice,
  onStartQuickPractice,
  onStartMock,
}) => {
  const [selectedMode, setSelectedMode] = useState<'treino' | 'simulado'>('treino');
  const [selectedSources, setSelectedSources] = useState<SourceName[]>(() => loadSavedSources());
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [count, setCount] = useState<number>(10);
  const [minutes, setMinutes] = useState<number>(30);
  const [showSubjects, setShowSubjects] = useState(false);

  // Persist only selected bancas/sources until the user changes them
  useEffect(() => {
    try {
      localStorage.setItem(SOURCES_STORAGE_KEY, JSON.stringify(selectedSources));
    } catch {
      // ignore storage failure
    }
  }, [selectedSources]);

  const toggleSource = (name: SourceName) => {
    setSelectedSources((prev) => {
      if (prev.includes(name)) {
        if (prev.length === 1) return prev;
        return prev.filter((s) => s !== name);
      }
      return [...prev, name];
    });
  };

  const toggleSubject = (subject: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const handleStart = () => {
    if (selectedMode === 'treino') {
      onStartQuickPractice(selectedSources, count, selectedSubjects);
    } else {
      onStartMock(selectedSources, count, minutes, selectedSubjects);
    }
  };

  const subjectSummary =
    selectedSubjects.length === 0
      ? 'Todas'
      : selectedSubjects.length === 1
      ? selectedSubjects[0]
      : `${selectedSubjects.length} selecionadas`;

  return (
    <div className="space-y-5 pb-28 max-w-xl mx-auto">
      <header className="pt-safe">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Questões
        </h1>
      </header>

      {/* Two large primary mode cards */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setSelectedMode('treino')}
          className={`w-full min-h-[78px] rounded-2xl px-4 py-3.5 flex items-center gap-4 text-left border transition active:scale-[0.99] ${
            selectedMode === 'treino'
              ? 'bg-white dark:bg-[#101018] border-[var(--accent)] shadow-[0_0_24px_var(--accent-soft)]'
              : 'bg-white dark:bg-[#0D0D13] border-zinc-200/80 dark:border-white/[0.08] hover:border-zinc-300 dark:hover:border-white/20'
          }`}
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-white"
            style={{
              background:
                'linear-gradient(135deg, var(--accent-grad-start), var(--accent-grad-end))',
            }}
          >
            <Zap className="w-6 h-6 fill-white" />
          </div>
          <span className="font-display text-lg font-bold text-zinc-900 dark:text-white flex-1">
            Treino rápido
          </span>
          <span
            className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${
              selectedMode === 'treino'
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-zinc-300 dark:border-white/15 text-zinc-400'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedMode('simulado')}
          className={`w-full min-h-[78px] rounded-2xl px-4 py-3.5 flex items-center gap-4 text-left border transition active:scale-[0.99] ${
            selectedMode === 'simulado'
              ? 'bg-white dark:bg-[#101018] border-[var(--accent)] shadow-[0_0_24px_var(--accent-soft)]'
              : 'bg-white dark:bg-[#0D0D13] border-zinc-200/80 dark:border-white/[0.08] hover:border-zinc-300 dark:hover:border-white/20'
          }`}
        >
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 text-white"
            style={{
              background:
                'linear-gradient(135deg, var(--accent-grad-start), var(--accent-grad-end))',
            }}
          >
            <FileClock className="w-6 h-6" />
          </div>
          <span className="font-display text-lg font-bold text-zinc-900 dark:text-white flex-1">
            Simulado
          </span>
          <span
            className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${
              selectedMode === 'simulado'
                ? 'border-[var(--accent)] text-[var(--accent)]'
                : 'border-zinc-300 dark:border-white/15 text-zinc-400'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      </div>

      {/* Multi-select sources */}
      <section className="space-y-2.5 pt-1">
        <div className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Bancas</div>
        <div className="flex flex-wrap gap-2">
          {SOURCE_NAMES.map((name) => {
            const active = selectedSources.includes(name);
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggleSource(name)}
                className={`min-h-[40px] px-4 rounded-xl text-sm font-medium flex items-center gap-1.5 border transition active:scale-95 ${
                  active
                    ? 'text-white border-transparent shadow-[0_4px_16px_var(--accent-glow)]'
                    : 'bg-white dark:bg-[#0E0E14] border-zinc-200 dark:border-white/12 text-zinc-700 dark:text-zinc-300 hover:border-zinc-400 dark:hover:border-white/25'
                }`}
                style={
                  active
                    ? {
                        background:
                          'linear-gradient(125deg, var(--accent-grad-start), var(--accent))',
                      }
                    : undefined
                }
              >
                <span>{name}</span>
                {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Minimalist subject filter trigger — options appear only after tapping */}
      <section className="space-y-2.5">
        <button
          type="button"
          onClick={() => setShowSubjects((s) => !s)}
          aria-expanded={showSubjects}
          className="w-full min-h-[46px] rounded-xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/10 px-4 flex items-center justify-between gap-3 text-sm transition hover:border-[var(--accent)]/50"
        >
          <span className="flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-100">
            <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            <span>Matérias</span>
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[55%]">
            {subjectSummary}
          </span>
        </button>

        {showSubjects && (
          <div className="rounded-2xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubjects([])}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium border transition ${
                selectedSubjects.length === 0
                  ? 'text-white border-transparent'
                  : 'bg-zinc-50 dark:bg-[#14141C] border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
              }`}
              style={
                selectedSubjects.length === 0
                  ? {
                      background:
                        'linear-gradient(125deg, var(--accent-grad-start), var(--accent))',
                    }
                  : undefined
              }
            >
              Todas
            </button>
            {availableSubjects.map((sub) => {
              const active = selectedSubjects.includes(sub);
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => toggleSubject(sub)}
                  className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium flex items-center gap-1 border transition ${
                    active
                      ? 'text-white border-transparent'
                      : 'bg-zinc-50 dark:bg-[#14141C] border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                  }`}
                  style={
                    active
                      ? {
                          background:
                            'linear-gradient(125deg, var(--accent-grad-start), var(--accent))',
                        }
                      : undefined
                  }
                >
                  <span>{sub}</span>
                  {active && <Check className="w-3 h-3 stroke-[2.5]" />}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Question count */}
      <section className="space-y-2.5">
        <div className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
          Quantidade de questões
        </div>
        <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-zinc-200/70 dark:bg-[#0F0F16] border border-zinc-200/60 dark:border-white/[0.07]">
          {[5, 10, 20, 30].map((num) => {
            const active = count === num;
            return (
              <button
                key={num}
                type="button"
                onClick={() => setCount(num)}
                className={`min-h-[44px] rounded-xl font-mono text-sm font-semibold tabular-nums transition ${
                  active
                    ? 'text-white shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
                style={
                  active
                    ? {
                        background:
                          'linear-gradient(125deg, var(--accent-grad-start), var(--accent))',
                      }
                    : undefined
                }
              >
                {num}
              </button>
            );
          })}
        </div>
      </section>

      {/* Mock Exam duration */}
      {selectedMode === 'simulado' && (
        <section className="space-y-2.5">
          <div className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Tempo</div>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-zinc-200/70 dark:bg-[#0F0F16] border border-zinc-200/60 dark:border-white/[0.07]">
            {[15, 30, 45, 60].map((m) => {
              const active = minutes === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinutes(m)}
                  className={`min-h-[44px] rounded-xl font-mono text-sm font-semibold tabular-nums transition ${
                    active
                      ? 'text-white shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                  style={
                    active
                      ? {
                          background:
                            'linear-gradient(125deg, var(--accent-grad-start), var(--accent))',
                        }
                      : undefined
                  }
                >
                  {m}m
                </button>
              );
            })}
          </div>
        </section>
      )}

      {notice && (
        <div className="text-xs text-amber-600 dark:text-amber-400 text-center">{notice}</div>
      )}

      <button
        type="button"
        disabled={isStarting}
        onClick={handleStart}
        className="cta-wave-bg w-full min-h-[54px] rounded-2xl text-white font-semibold text-base flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] transition"
      >
        {isStarting ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <>
            <span>Começar</span>
            <ArrowRight className="w-5 h-5" />
          </>
        )}
      </button>
    </div>
  );
};
