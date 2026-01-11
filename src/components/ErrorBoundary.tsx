import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-red-950 text-white p-8 flex flex-col items-center justify-center font-mono">
            <h1 className="text-2xl font-bold mb-4">Application Crashed</h1>
            <div className="bg-black/50 p-4 rounded border border-red-800 max-w-2xl overflow-auto whitespace-pre-wrap">
                {this.state.error?.toString()}
            </div>
            <button 
                className="mt-4 px-4 py-2 bg-red-800 hover:bg-red-700 rounded"
                onClick={() => window.location.reload()}
            >
                Reload
            </button>
        </div>
      );
    }

    return this.props.children;
  }
}
