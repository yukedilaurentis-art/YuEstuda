import React, { useState } from 'react';
import { ArrowRight, Check, Clock, Target, User } from 'lucide-react';
import { DAILY_MINUTES_OPTIONS, GOALS, minutesToDailyQuestions } from '../data/constants';
import { GoalId } from '../types';
import { BrandLogo } from './BrandLogo';

interface OnboardingProps {
  onComplete: (data: { name: string; goal: GoalId; dailyMinutes: number; dailyQuestionsGoal: number }) => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState<GoalId>('BNB');
  const [dailyMinutes, setDailyMinutes] = useState(15);

  const canAdvanceName = name.trim().length >= 2;

  const handleFinish = () => {
    onComplete({
      name: name.trim(),
      goal,
      dailyMinutes,
      dailyQuestionsGoal: minutesToDailyQuestions(dailyMinutes),
    });
  };

  return (
    <div className="min-h-screen bg-[#F6F6FA] dark:bg-[#050507] text-zinc-900 dark:text-[#F5F5F7] flex flex-col justify-between px-5 pb-5 pt-safe sm:p-8">
      <div className="w-full max-w-lg mx-auto pt-2 flex items-center justify-between">
        <BrandLogo size="md" />
        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
          {step} / 3
        </span>
      </div>

      <div className="w-full max-w-lg mx-auto my-8">
        <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-white/10 overflow-hidden mb-8">
          <div
            className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-400 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 text-violet-600 dark:text-violet-400">
              <User className="w-6 h-6" />
              <span className="text-sm font-medium">Primeiro passo</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Como você quer ser chamado?
            </h1>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && canAdvanceName && setStep(2)}
              placeholder="Digite seu nome"
              maxLength={60}
              className="w-full min-h-[56px] rounded-2xl bg-white dark:bg-[#111117] border border-zinc-200 dark:border-white/10 px-5 text-lg font-medium text-zinc-900 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 text-violet-600 dark:text-violet-400">
              <Target className="w-6 h-6" />
              <span className="text-sm font-medium">Objetivo</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight">
              Qual prova você vai estudar?
            </h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[52vh] overflow-y-auto pr-1">
              {GOALS.map((g) => {
                const selected = goal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoal(g.id)}
                    className={`min-h-[56px] rounded-2xl px-4 py-3 text-left flex items-center justify-between border transition active:scale-[0.99] ${
                      selected
                        ? 'bg-violet-600/15 border-violet-500 text-zinc-900 dark:text-white'
                        : 'bg-white dark:bg-[#111117] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-violet-400/50'
                    }`}
                  >
                    <span className="font-semibold text-[15px]">{g.label}</span>
                    {selected && <Check className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 text-violet-600 dark:text-violet-400">
              <Clock className="w-6 h-6" />
              <span className="text-sm font-medium">Meta diária</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight">
              Quantos minutos por dia?
            </h1>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {DAILY_MINUTES_OPTIONS.map((min) => {
                const selected = dailyMinutes === min;
                return (
                  <button
                    key={min}
                    type="button"
                    onClick={() => setDailyMinutes(min)}
                    className={`min-h-[68px] rounded-2xl px-4 py-3 border flex flex-col items-center justify-center transition active:scale-[0.98] ${
                      selected
                        ? 'bg-violet-600/15 border-violet-500 text-zinc-900 dark:text-white'
                        : 'bg-white dark:bg-[#111117] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300 hover:border-violet-400/50'
                    }`}
                  >
                    <span className="font-display text-xl font-bold tabular-nums">{min} min</span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {minutesToDailyQuestions(min)} questões
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="w-full max-w-lg mx-auto pb-safe flex items-center gap-3">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="min-h-[54px] px-5 rounded-2xl bg-zinc-200/80 dark:bg-white/10 text-zinc-900 dark:text-white font-semibold hover:bg-zinc-300 dark:hover:bg-white/15 transition"
          >
            Voltar
          </button>
        )}
        <button
          type="button"
          disabled={step === 1 && !canAdvanceName}
          onClick={() => {
            if (step === 1) setStep(2);
            else if (step === 2) setStep(3);
            else handleFinish();
          }}
          className="cta-wave-bg flex-1 min-h-[54px] rounded-2xl text-white font-semibold text-base flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99] transition"
        >
          <span>{step === 3 ? 'Começar agora' : 'Continuar'}</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
