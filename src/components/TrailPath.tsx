import React from 'react';
import {
  BookOpen,
  Briefcase,
  Calculator,
  Check,
  ChevronRight,
  Cpu,
  FlaskConical,
  Globe,
  Landmark,
  Lock,
  Scale,
  Shield,
  Sigma,
  Upload,
} from 'lucide-react';
import { Question, TrailNode } from '../types';

export interface NodeStatusInfo {
  node: TrailNode;
  status: 'completed' | 'current' | 'available' | 'waiting' | 'locked';
  officialCount: number;
  ineditaCount: number;
  questions: Question[];
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  book: BookOpen,
  sigma: Sigma,
  calculator: Calculator,
  landmark: Landmark,
  cpu: Cpu,
  globe: Globe,
  shield: Shield,
  scale: Scale,
  briefcase: Briefcase,
  flask: FlaskConical,
};

interface TrailPathProps {
  nodes: NodeStatusInfo[];
  onSelectNode: (info: NodeStatusInfo) => void;
  compact?: boolean;
}

export const TrailPath: React.FC<TrailPathProps> = ({ nodes, onSelectNode, compact = false }) => {
  const list = compact ? nodes.slice(0, 6) : nodes;

  return (
    <div className="relative flex flex-col">
      {list.map((info, idx) => {
        const Icon = ICONS[info.node.iconKey] || BookOpen;
        const isLast = idx === list.length - 1;
        const isCompleted = info.status === 'completed';
        const isCurrent = info.status === 'current';
        const isLocked = info.status === 'locked';
        const isWaiting = info.status === 'waiting';
        const nextCompleted = !isLast && (info.status === 'completed' || info.status === 'current');
        const offsetClass = idx % 2 === 1 ? 'pl-3 sm:pl-6' : '';

        return (
          <div key={info.node.id} className={`relative flex items-start gap-4 ${offsetClass}`}>
            {/* Connecting vertical track */}
            <div className="relative flex flex-col items-center shrink-0 w-16">
              {idx > 0 && (
                <div
                  className={`absolute -top-4 w-[3px] h-4 rounded-full ${
                    info.status === 'completed' || info.status === 'current'
                      ? 'bg-gradient-to-b from-violet-500 to-violet-600'
                      : 'border-l-[2px] border-dashed border-zinc-300 dark:border-white/15 bg-transparent'
                  }`}
                />
              )}

              <button
                type="button"
                disabled={isLocked}
                onClick={() => onSelectNode(info)}
                aria-label={`${info.node.materia}: ${info.node.assunto}`}
                className={`relative z-10 rounded-full flex items-center justify-center transition-all duration-150 ${
                  isCurrent
                    ? 'w-16 h-16 bg-gradient-to-br from-violet-500 to-purple-700 text-white shadow-[0_0_28px_rgba(139,92,246,0.55)] ring-4 ring-violet-500/25 active:scale-95'
                    : isCompleted
                    ? 'w-12 h-12 bg-violet-600 text-white shadow-[0_4px_16px_rgba(124,58,237,0.4)] active:scale-95'
                    : isWaiting
                    ? 'w-12 h-12 bg-white dark:bg-[#14141C] border-2 border-amber-500/60 text-amber-500 hover:border-amber-400 active:scale-95'
                    : isLocked
                    ? 'w-12 h-12 bg-zinc-100 dark:bg-[#111116] border border-zinc-200 dark:border-white/10 text-zinc-400 dark:text-zinc-600 cursor-not-allowed'
                    : 'w-12 h-12 bg-white dark:bg-[#14141C] border-2 border-violet-500/50 text-violet-600 dark:text-violet-300 hover:border-violet-400 active:scale-95'
                }`}
              >
                {isCompleted ? (
                  <Check className="w-6 h-6 stroke-[2.75]" />
                ) : isLocked ? (
                  <Lock className="w-4 h-4" />
                ) : isWaiting ? (
                  <Upload className="w-5 h-5" />
                ) : (
                  <Icon className={isCurrent ? 'w-7 h-7' : 'w-5 h-5'} />
                )}
              </button>

              {!isLast && (
                <div
                  className={`w-[3px] min-h-[28px] flex-1 my-1 rounded-full ${
                    nextCompleted
                      ? 'bg-gradient-to-b from-violet-600/80 to-violet-500/25'
                      : 'border-l-[2px] border-dashed border-zinc-300 dark:border-white/15 bg-transparent'
                  }`}
                />
              )}
            </div>

            {/* Node info button */}
            <button
              type="button"
              disabled={isLocked}
              onClick={() => onSelectNode(info)}
              className={`flex-1 min-w-0 text-left rounded-2xl px-4 py-3 mb-3 flex items-center justify-between gap-3 border transition ${
                isCurrent
                  ? 'bg-violet-600/10 dark:bg-violet-500/[0.12] border-violet-500/40'
                  : isLocked
                  ? 'bg-transparent border-transparent opacity-55 cursor-not-allowed'
                  : 'bg-white dark:bg-[#0F0F14] border-zinc-200/80 dark:border-white/[0.07] hover:border-violet-500/40 active:scale-[0.99]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
                  {info.node.materia}
                </div>
                <div className="font-display font-semibold text-[15px] text-zinc-900 dark:text-white truncate mt-0.5">
                  {info.node.shortTitle}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5 tabular-nums">
                  {isCompleted ? (
                    <span className="text-violet-600 dark:text-violet-400 font-medium">Concluída</span>
                  ) : isCurrent ? (
                    <span className="text-violet-600 dark:text-violet-300 font-medium">Lição atual</span>
                  ) : isWaiting ? (
                    <span className="text-amber-600 dark:text-amber-400 font-medium">Aguardando questões</span>
                  ) : isLocked ? (
                    <span>Bloqueada</span>
                  ) : (
                    <span>Disponível</span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    {info.officialCount > 0
                      ? `${info.officialCount} questões`
                      : info.ineditaCount > 0
                      ? `${info.ineditaCount} inéditas`
                      : 'Em breve'}
                  </span>
                </div>
              </div>

              <div className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-300">
                {isCompleted ? (
                  <Check className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                ) : isLocked ? (
                  <Lock className="w-4 h-4 text-zinc-400 dark:text-zinc-600" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
};
