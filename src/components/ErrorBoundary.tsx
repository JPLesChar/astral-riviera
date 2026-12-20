import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Application error caught by ErrorBoundary:', error.message);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#120D1D] text-[#F6EBD4] flex items-center justify-center p-6 halftone-surface">
          <div className="max-w-md rounded-xl border brass-frame bg-[#1B132A] p-6 text-center space-y-4">
            <h1 className="font-display text-3xl tracking-wide text-[#FFD166]">
              Astral Riviera
            </h1>
            <p className="text-sm text-[#F6EBD4]/80">
              Something interrupted the pinball cabinet. Reload to resume play.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#F25444] px-5 py-2.5 text-sm font-bold text-[#FFF9EC] hover:bg-[#ff6657]"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
