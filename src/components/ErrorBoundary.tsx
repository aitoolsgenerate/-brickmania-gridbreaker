import { Component, type ErrorInfo, type ReactNode } from 'react';
import { resetProgressStorage } from '../utils/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Brick Mania runtime error:', error, info);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetAndReload = (): void => {
    try {
      resetProgressStorage();
      localStorage.removeItem('brick_mania_settings_v1');
    } catch {
      // Ignore storage errors during recovery
    }
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      const message =
        this.state.error?.message || 'An unexpected runtime error occurred.';

      return (
        <div
          role="alert"
          className="min-h-dvh w-full bg-[#060709] text-zinc-100 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#0E1117] border border-red-900/60 rounded-2xl p-6 shadow-2xl">
            <h1 className="font-display text-2xl font-bold text-red-400">
              Something Went Wrong
            </h1>
            <p className="mt-2 text-sm text-zinc-300">
              Brick Mania encountered an error while rendering.
            </p>

            <pre className="mt-4 p-3 rounded-xl bg-black/60 border border-zinc-800 text-xs text-red-300 font-mono whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
              {message}
            </pre>

            <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-semibold text-sm cursor-pointer transition-colors"
              >
                Reload Game
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-medium text-sm cursor-pointer transition-colors"
              >
                Reset Data &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
