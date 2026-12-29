import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kendala pada tampilan aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as {
          error?: string;
          operationType?: string;
          path?: string;
        };
        if (parsed?.error) {
          friendly = `Operasi ${parsed.operationType || 'data'} pada "${parsed.path || 'koleksi'}" tidak dapat diproses: ${parsed.error}`;
        }
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="tpq-ambient-canvas flex min-h-screen items-center justify-center p-6">
          <div className="glass-panel max-w-md rounded-2xl p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#6E4D41]/12 text-[#6E4D41]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="font-serif text-xl font-bold text-[#2E201D]">
              Mohon Muat Ulang Halaman
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6E4D41]">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#2E201D] px-5 py-2.5 text-sm font-semibold text-[#F7F2E9] transition hover:bg-[#6E4D41]"
            >
              <RefreshCw className="h-4 w-4" />
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
