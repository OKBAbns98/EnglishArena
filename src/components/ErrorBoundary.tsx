import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly =
        'Something went wrong while loading your workspace. Reload the page to continue.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly =
          'Your account does not have permission for that database operation. Please sign out and sign back in with a verified Google account.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendly =
          'Daily database quota has been reached on the free plan. Your local browser progress remains safe and cloud sync will resume after the daily reset.';
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F8F5] px-5 text-[#0B2E22] dark:bg-[#08130E] dark:text-[#EAF3EC]">
          <div className="max-w-md rounded-2xl border border-[#D5DED7] bg-white p-7 dark:border-[#1E352A] dark:bg-[#10241B]">
            <h1 className="font-display text-xl font-bold">
              Workspace needs a refresh
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4D6358] dark:text-[#9DB3A5]">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#12633F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D4D31] dark:bg-[#3DBB7D] dark:text-[#06150E]"
            >
              Reload English Arena
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
