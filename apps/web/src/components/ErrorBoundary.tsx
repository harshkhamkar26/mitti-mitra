import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Something went wrong.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-6 text-center space-y-3">
          <h2 className="text-lg font-bold text-red-900">This screen hit an unexpected error</h2>
          <p className="text-sm text-red-800">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="tap-target rounded-xl bg-mm-primary px-5 py-2.5 text-sm font-bold text-white"
          >
            Reload App
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
