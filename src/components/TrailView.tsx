import React, { useState } from 'react';
import { X } from 'lucide-react';
import { GOALS } from '../data/constants';
import { GoalId } from '../types';
import { NodeStatusInfo, TrailPath } from './TrailPath';

interface TrailViewProps {
  currentGoal: GoalId;
  nodes: NodeStatusInfo[];
  onChangeGoal: (goal: GoalId) => void;
  onSelectNode: (info: NodeStatusInfo) => void;
  onStartNodePractice: (info: NodeStatusInfo) => void;
}

export const TrailView: React.FC<TrailViewProps> = ({
  currentGoal,
  nodes,
  onChangeGoal,
  onSelectNode,
  onStartNodePractice,
}) => {
  const [waitingModal, setWaitingModal] = useState<NodeStatusInfo | null>(null);
  const completedCount = nodes.filter((n) => n.status === 'completed').length;

  const handleTap = (info: NodeStatusInfo) => {
    if (info.status === 'waiting' || info.questions.length === 0) {
      setWaitingModal(info);
      return;
    }
    onSelectNode(info);
  };

  return (
    <div className="space-y-5 pb-28">
      <header className="pt-safe flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Trilha
        </h1>
        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
          {completedCount}/{nodes.length}
        </span>
      </header>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {GOALS.map((g) => {
          const active = g.id === currentGoal;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => onChangeGoal(g.id)}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border transition ${
                active
                  ? 'text-white border-transparent'
                  : 'bg-white dark:bg-[#0E0E14] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300'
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
              {g.short}
            </button>
          );
        })}
      </div>

      <div className="max-w-2xl">
        <TrailPath nodes={nodes} onSelectNode={handleTap} />
      </div>

      {waitingModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#111117] border border-zinc-200 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-white">
                {waitingModal.node.assunto}
              </h2>
              <button
                type="button"
                onClick={() => setWaitingModal(null)}
                className="w-9 h-9 rounded-full bg-zinc-100 dark:bg-white/10 flex items-center justify-center text-zinc-500 dark:text-zinc-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const target = waitingModal;
                setWaitingModal(null);
                onStartNodePractice(target);
              }}
              className="cta-wave-bg w-full min-h-[50px] rounded-2xl text-white font-semibold text-sm transition"
            >
              Treinar com inéditas
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
