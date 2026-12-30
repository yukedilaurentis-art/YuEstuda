import React from 'react';
import { Home, Map as MapIcon, FileCheck2, RefreshCw, User } from 'lucide-react';
import { ActiveTab } from '../types';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
  dueCount: number;
}

const ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'inicio', label: 'Início', icon: Home },
  { id: 'trilha', label: 'Trilha', icon: MapIcon },
  { id: 'questoes', label: 'Questões', icon: FileCheck2 },
  { id: 'revisao', label: 'Revisão', icon: RefreshCw },
  { id: 'perfil', label: 'Perfil', icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChange, dueCount }) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 px-3 pb-safe pointer-events-none">
      <nav
        aria-label="Navegação principal"
        className="glass-nav pointer-events-auto mx-auto max-w-[460px] md:max-w-[540px] rounded-[28px] p-1.5 grid grid-cols-5 items-center gap-0.5"
      >
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[48px] rounded-[22px] flex flex-col items-center justify-center gap-0.5 transition-all duration-150 active:scale-95 ${
                isActive
                  ? 'bg-violet-600/20 dark:bg-violet-500/25 text-violet-700 dark:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <div className="relative">
                <Icon className={`w-[20px] h-[20px] ${isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                {item.id === 'revisao' && dueCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-violet-600 text-[10px] font-bold text-white flex items-center justify-center tabular-nums leading-none">
                    {dueCount > 99 ? '99+' : dueCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
