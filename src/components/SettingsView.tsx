import React, { useRef, useState } from 'react';
import {
  Bell,
  Camera,
  ChevronLeft,
  Cloud,
  Download,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  Vibrate,
  Volume2,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { DAILY_MINUTES_OPTIONS, GOALS, minutesToDailyQuestions } from '../data/constants';
import { ACCENT_PALETTES } from '../services/preferences';
import { AccentColor, AppState, GoalId } from '../types';
import { usePWAInstall } from '../hooks/usePWA';

interface SettingsViewProps {
  state: AppState;
  user: FirebaseUser | null;
  isSyncing: boolean;
  syncStatus: string;
  onBack: () => void;
  onUpdateProfile: (patch: Partial<AppState['profile']>) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  onClearCache: () => void;
  onResetProgress: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  user,
  isSyncing,
  syncStatus,
  onBack,
  onUpdateProfile,
  onSignIn,
  onSignOut,
  onSyncNow,
  onClearCache,
  onResetProgress,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [confirmReset, setConfirmReset] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dataNotice, setDataNotice] = useState('');

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setDataNotice('Escolha uma imagem menor que 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateProfile({ photoDataUrl: reader.result });
        setDataNotice('Foto atualizada.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleToggleNotifications = async () => {
    const next = !state.profile.notificationsEnabled;
    if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }
    onUpdateProfile({ notificationsEnabled: next });
  };

  const currentAccent: AccentColor = state.profile.accentColor || 'violet';
  const soundEnabled = state.profile.soundEnabled !== false;
  const vibrationEnabled = state.profile.vibrationEnabled !== false;

  const selectCls =
    'w-full min-h-[44px] rounded-xl bg-zinc-50 dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 px-3 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent)]';

  return (
    <div className="min-h-screen bg-[#F6F6FA] dark:bg-[#050507] text-zinc-900 dark:text-[#F5F5F7] pb-20">
      <div className="max-w-xl mx-auto px-4 pt-safe space-y-5">
        {/* Top bar */}
        <header className="flex items-center gap-3 py-3 sticky top-0 z-20 bg-[#F6F6FA]/90 dark:bg-[#050507]/90 backdrop-blur-md">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar"
            className="w-10 h-10 rounded-full bg-white dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 flex items-center justify-center shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="font-display text-2xl font-bold tracking-tight">Configurações</h1>
        </header>

        {/* Perfil: Foto, Nome, Objetivo, Meta diária */}
        <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-4">
          <h2 className="font-display font-bold text-sm text-zinc-500 dark:text-zinc-400">
            Perfil
          </h2>

          <div className="flex items-center gap-4">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoSelect}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="relative w-16 h-16 rounded-full overflow-hidden bg-zinc-200 dark:bg-[#181822] flex items-center justify-center shrink-0 ring-2 ring-[var(--accent)]/50"
              aria-label="Trocar foto"
            >
              {state.profile.photoDataUrl ? (
                <img
                  src={state.profile.photoDataUrl}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-xl font-bold text-zinc-700 dark:text-white">
                  {(state.profile.name || 'E').charAt(0).toUpperCase()}
                </span>
              )}
              <span className="absolute bottom-0 inset-x-0 h-5 bg-black/60 flex items-center justify-center">
                <Camera className="w-3 h-3 text-white" />
              </span>
            </button>

            <div className="flex-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[38px] px-3.5 rounded-xl bg-zinc-100 dark:bg-white/10 text-sm font-medium"
              >
                Trocar foto
              </button>
              {state.profile.photoDataUrl && (
                <button
                  type="button"
                  onClick={() => onUpdateProfile({ photoDataUrl: undefined })}
                  className="min-h-[38px] px-3 rounded-xl text-sm text-rose-500 hover:bg-rose-500/10"
                >
                  Remover
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-500 dark:text-zinc-400 mb-1 block">Nome</label>
            <input
              type="text"
              value={state.profile.name}
              onChange={(e) => onUpdateProfile({ name: e.target.value })}
              maxLength={60}
              className={selectCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-500 dark:text-zinc-400 mb-1 block">Objetivo</label>
              <select
                value={state.profile.goal}
                onChange={(e) => onUpdateProfile({ goal: e.target.value as GoalId })}
                className={selectCls}
              >
                {GOALS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-zinc-500 dark:text-zinc-400 mb-1 block">Meta diária</label>
              <select
                value={state.profile.dailyMinutes}
                onChange={(e) => {
                  const min = Number(e.target.value);
                  onUpdateProfile({
                    dailyMinutes: min,
                    dailyQuestionsGoal: minutesToDailyQuestions(min),
                  });
                }}
                className={selectCls}
              >
                {DAILY_MINUTES_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m} min ({minutesToDailyQuestions(m)} questões)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Aparência: Tema + Cor de destaque */}
        <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-4">
          <h2 className="font-display font-bold text-sm text-zinc-500 dark:text-zinc-400">
            Aparência
          </h2>

          <button
            type="button"
            onClick={() =>
              onUpdateProfile({ theme: state.profile.theme === 'dark' ? 'light' : 'dark' })
            }
            className="w-full min-h-[48px] rounded-xl bg-zinc-50 dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 px-4 flex items-center justify-between text-sm font-medium"
          >
            <span className="flex items-center gap-2.5">
              {state.profile.theme === 'dark' ? (
                <Moon className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              Tema
            </span>
            <span className="text-zinc-500 dark:text-zinc-400">
              {state.profile.theme === 'dark' ? 'Escuro' : 'Claro'}
            </span>
          </button>

          <div className="space-y-2">
            <span className="text-xs text-zinc-500 dark:text-zinc-400 block">Cor de destaque</span>
            <div className="flex items-center gap-2.5">
              {ACCENT_PALETTES.map((p) => {
                const active = currentAccent === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdateProfile({ accentColor: p.id })}
                    aria-label={p.label}
                    className={`w-10 h-10 rounded-full transition active:scale-95 ${
                      active ? 'ring-2 ring-offset-2 ring-white dark:ring-offset-[#0E0E14] scale-105' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: p.primary }}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* Notificações, Som, Vibração */}
        <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-2.5">
          <h2 className="font-display font-bold text-sm text-zinc-500 dark:text-zinc-400 mb-1">
            Preferências
          </h2>

          <button
            type="button"
            onClick={handleToggleNotifications}
            className="w-full min-h-[48px] rounded-xl bg-zinc-50 dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 px-4 flex items-center justify-between text-sm font-medium"
          >
            <span className="flex items-center gap-2.5">
              <Bell className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Notificações
            </span>
            <span className="text-zinc-500 dark:text-zinc-400">
              {state.profile.notificationsEnabled ? 'Ativo' : 'Desativado'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateProfile({ soundEnabled: !soundEnabled })}
            className="w-full min-h-[48px] rounded-xl bg-zinc-50 dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 px-4 flex items-center justify-between text-sm font-medium"
          >
            <span className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Som
            </span>
            <span className="text-zinc-500 dark:text-zinc-400">
              {soundEnabled ? 'Ativo' : 'Desativado'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateProfile({ vibrationEnabled: !vibrationEnabled })}
            className="w-full min-h-[48px] rounded-xl bg-zinc-50 dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 px-4 flex items-center justify-between text-sm font-medium"
          >
            <span className="flex items-center gap-2.5">
              <Vibrate className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Vibração
            </span>
            <span className="text-zinc-500 dark:text-zinc-400">
              {vibrationEnabled ? 'Ativa' : 'Desativada'}
            </span>
          </button>
        </section>

        {/* Conta */}
        <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-sm text-zinc-500 dark:text-zinc-400">
              Conta
            </h2>
            {syncStatus && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{syncStatus}</span>
            )}
          </div>

          {user ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-sm font-medium truncate">
                <Cloud className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                <span className="truncate">{user.displayName || user.email}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={onSyncNow}
                  className="min-h-[44px] rounded-xl cta-wave-bg text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                  Sincronizar
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[44px] rounded-xl bg-zinc-100 dark:bg-white/10 text-sm font-semibold flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sair
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="w-full min-h-[48px] rounded-xl cta-wave-bg text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              Entrar com Google
            </button>
          )}
        </section>

        {/* Dados */}
        <section className="rounded-3xl bg-white dark:bg-[#0E0E14] border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-2.5">
          <h2 className="font-display font-bold text-sm text-zinc-500 dark:text-zinc-400 mb-1">
            Dados
          </h2>

          {!isInstalled && (isInstallable || isIOS) && (
            <button
              type="button"
              onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
              className="w-full min-h-[48px] rounded-xl bg-zinc-50 dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 px-4 flex items-center gap-2.5 text-sm font-medium"
            >
              <Download className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Adicionar à tela inicial
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClearCache();
              setDataNotice('Cache limpo.');
            }}
            className="w-full min-h-[48px] rounded-xl bg-zinc-50 dark:bg-[#14141C] border border-zinc-200 dark:border-white/10 px-4 flex items-center justify-between text-sm font-medium"
          >
            <span className="flex items-center gap-2.5">
              <RefreshCw className="w-4 h-4" style={{ color: 'var(--accent)' }} />
              Limpar cache de questões
            </span>
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              {state.enemCache.length}
            </span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full min-h-[48px] rounded-xl bg-rose-500/10 border border-rose-500/20 px-4 flex items-center gap-2.5 text-sm font-medium text-rose-500"
            >
              <Trash2 className="w-4 h-4" />
              Zerar progresso
            </button>
          ) : (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-rose-500">Confirmar?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-200 dark:bg-white/10 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    setDataNotice('Progresso zerado.');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                >
                  Zerar
                </button>
              </div>
            </div>
          )}

          {dataNotice && (
            <div className="text-xs text-zinc-500 dark:text-zinc-400 pt-1">{dataNotice}</div>
          )}
        </section>
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#111117] border border-zinc-200 dark:border-white/10 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold">Adicionar à tela inicial</h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              1. Toque em <strong>Compartilhar</strong>.<br />
              2. Escolha <strong>Adicionar à Tela de Início</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[46px] rounded-xl cta-wave-bg text-white font-semibold text-sm"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
