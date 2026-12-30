import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import loginStudyBg from '../assets/images/login_study_night_1798615164135.jpg';

interface LoginViewProps {
  onGoogleLogin: () => Promise<boolean>;
  onContinueWithoutLogin: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onGoogleLogin,
  onContinueWithoutLogin,
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogle = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const ok = await onGoogleLogin();
      if (!ok) {
        setErrorMsg('Não foi possível entrar agora. Tente novamente.');
      }
    } catch {
      setErrorMsg('Não foi possível entrar agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#050507] text-white overflow-hidden flex flex-col justify-end">
      {/* Custom atmospheric twilight study background */}
      <img
        src={loginStudyBg}
        alt="Mesa de estudos à noite"
        className="absolute inset-0 w-full h-full object-cover object-top select-none pointer-events-none"
        referrerPolicy="no-referrer"
      />

      {/* Smooth obsidian vignette fading into deep black at bottom */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(5,5,7,0.12) 0%, rgba(5,5,7,0.28) 38%, rgba(5,5,7,0.88) 62%, #050507 82%)',
        }}
      />

      {/* Foreground Brand + Login Actions */}
      <div className="relative z-10 w-full max-w-sm mx-auto px-6 pb-safe pt-safe flex flex-col items-center justify-end min-h-screen">
        <div className="w-full flex flex-col items-center text-center mb-10 pt-44">
          <svg
            className="w-24 h-24 drop-shadow-[0_12px_32px_rgba(139,92,246,0.5)]"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="loginYuL" x1="12" y1="10" x2="34" y2="38" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#E9D5FF" />
                <stop offset="100%" stopColor="#7C3AED" />
              </linearGradient>
              <linearGradient id="loginYuR" x1="52" y1="10" x2="22" y2="56" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#5B21B6" />
              </linearGradient>
            </defs>
            <path
              d="M14 14C19 10 25 12 28 18L36 31C38 35 35 40 31 40C28 40 25 38 23 34L14 20C11 16 11 16 14 14Z"
              fill="url(#loginYuL)"
            />
            <path
              d="M50 12C44 9 38 12 34 19L22 40C19 46 18 51 20 53C23 55 27 54 31 48L49 20C52 15 53 14 50 12Z"
              fill="url(#loginYuR)"
            />
          </svg>

          <h1 className="font-display text-4xl font-bold tracking-tight mt-2 text-white">
            Yu<span className="text-violet-400">Estuda</span>
          </h1>
        </div>

        <div className="w-full space-y-3 mb-8">
          <button
            type="button"
            disabled={loading}
            onClick={handleGoogle}
            className="w-full min-h-[54px] rounded-full bg-[#151520]/90 hover:bg-[#1E1E2E] border border-white/15 backdrop-blur-md px-5 flex items-center justify-center gap-3 text-[15px] font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] active:scale-[0.99] transition disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12Z"
                  />
                  <path
                    fill="#4285F4"
                    d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.3-1.1 2.4-2.2 3.1l3.4 2.6c2-1.8 2.5-4.6 2.5-8Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M6 14.3a5.8 5.8 0 0 1 0-4.6V6.9H2.5a9.6 9.6 0 0 0 0 10.2L6 14.3Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 21.6c2.7 0 5-.9 6.7-2.4l-3.4-2.6c-.9.6-2 .9-3.3.9-2.6 0-4.8-1.7-5.6-4.1l-3.5 2.7c1.7 3.3 5.1 5.5 9.1 5.5Z"
                  />
                </svg>
                <span>Continuar com o Google</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={onContinueWithoutLogin}
            className="w-full min-h-[56px] rounded-full bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 px-5 py-2 flex flex-col items-center justify-center gap-0.5 active:scale-[0.99] transition disabled:opacity-60"
          >
            <span className="text-[15px] font-medium text-zinc-200 leading-tight">
              Continuar sem login
            </span>
            <span className="text-[10px] text-amber-300/85 leading-tight tracking-wide">
              você poderá perder seu progresso
            </span>
          </button>

          {errorMsg && (
            <div className="text-center text-xs text-rose-400 pt-1">{errorMsg}</div>
          )}
        </div>
      </div>
    </div>
  );
};
