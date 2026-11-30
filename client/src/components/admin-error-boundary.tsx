import React, { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class AdminErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[Admin ErrorBoundary Caught]", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-zinc-950 border border-red-500/50 rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-500/20 border border-red-500 flex items-center justify-center text-red-400 font-bold text-lg">
                !
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-wide">ADMIN SYSTEM ANOMALY</h2>
                <p className="text-xs text-zinc-400">An unexpected exception was caught during admin render.</p>
              </div>
            </div>
            <div className="p-3 rounded bg-black/80 border border-zinc-800 text-xs font-mono text-red-400 max-h-48 overflow-y-auto whitespace-pre-wrap">
              {this.state.error?.message || "Unknown error"}
              {"\n"}
              {this.state.error?.stack}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  sessionStorage.clear();
                  window.location.href = "/admin";
                }}
                className="flex-1 bg-red-600 hover:bg-red-500 text-white font-mono text-xs font-bold py-2 px-4 rounded transition-colors"
              >
                RESET SESSION & RELOAD
              </button>
              <button
                onClick={() => window.location.reload()}
                className="border border-zinc-700 hover:bg-zinc-800 text-zinc-300 font-mono text-xs font-bold py-2 px-4 rounded transition-colors"
              >
                RETRY
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
