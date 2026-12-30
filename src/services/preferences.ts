import { AccentColor } from '../types';

export interface AccentPalette {
  id: AccentColor;
  label: string;
  primary: string;
  hover: string;
  soft: string;
  glow: string;
  gradientStart: string;
  gradientEnd: string;
}

export const ACCENT_PALETTES: AccentPalette[] = [
  {
    id: 'violet',
    label: 'Roxo',
    primary: '#7c3aed',
    hover: '#8b5cf6',
    soft: 'rgba(124, 58, 237, 0.16)',
    glow: 'rgba(139, 92, 246, 0.36)',
    gradientStart: '#8b5cf6',
    gradientEnd: '#5b21b6',
  },
  {
    id: 'blue',
    label: 'Azul',
    primary: '#2563eb',
    hover: '#3b82f6',
    soft: 'rgba(37, 99, 235, 0.16)',
    glow: 'rgba(59, 130, 246, 0.36)',
    gradientStart: '#3b82f6',
    gradientEnd: '#1d4ed8',
  },
  {
    id: 'emerald',
    label: 'Verde',
    primary: '#059669',
    hover: '#10b981',
    soft: 'rgba(5, 150, 105, 0.16)',
    glow: 'rgba(16, 185, 129, 0.34)',
    gradientStart: '#10b981',
    gradientEnd: '#047857',
  },
  {
    id: 'rose',
    label: 'Rosa',
    primary: '#e11d48',
    hover: '#f43f5e',
    soft: 'rgba(225, 29, 72, 0.16)',
    glow: 'rgba(244, 63, 94, 0.34)',
    gradientStart: '#f43f5e',
    gradientEnd: '#be123c',
  },
  {
    id: 'amber',
    label: 'Laranja',
    primary: '#d97706',
    hover: '#f59e0b',
    soft: 'rgba(217, 119, 6, 0.16)',
    glow: 'rgba(245, 158, 11, 0.34)',
    gradientStart: '#f59e0b',
    gradientEnd: '#b45309',
  },
];

export function applyAccentColor(color: AccentColor = 'violet'): void {
  const palette = ACCENT_PALETTES.find((p) => p.id === color) || ACCENT_PALETTES[0];
  const root = document.documentElement;
  root.style.setProperty('--accent', palette.primary);
  root.style.setProperty('--accent-hover', palette.hover);
  root.style.setProperty('--accent-soft', palette.soft);
  root.style.setProperty('--accent-glow', palette.glow);
  root.style.setProperty('--accent-grad-start', palette.gradientStart);
  root.style.setProperty('--accent-grad-end', palette.gradientEnd);
}

let audioCtx: AudioContext | null = null;

export function playFeedbackFeedback(
  isCorrect: boolean,
  soundEnabled: boolean,
  vibrationEnabled: boolean
): void {
  if (vibrationEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(isCorrect ? [28] : [35, 35, 45]);
    } catch {
      // ignore unsupported
    }
  }

  if (!soundEnabled || typeof window === 'undefined') return;
  try {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    if (isCorrect) {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.11);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.21);
    } else {
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.start(now);
      osc.stop(now + 0.21);
    }
  } catch {
    // ignore autoplay restriction
  }
}
