import React from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Ocorreu um erro inesperado.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('YuEstuda ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050507] text-[#F5F5F7] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#111116] border border-white/10 p-6 text-center space-y-4">
            <h2 className="font-display text-xl font-bold">Algo saiu do esperado</h2>
            <p className="text-sm text-zinc-400 break-words">
              Seus dados locais continuam salvos no aparelho. Recarregue para continuar estudando.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-semibold flex items-center justify-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar YuEstuda
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
