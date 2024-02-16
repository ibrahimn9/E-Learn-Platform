import { Component } from "react";

/**
 * Catches a rendering error below it and shows a recovery screen instead of
 * a blank page. Give it a `resetKey` (the current path) so moving to another
 * page clears the error.
 */
class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Unexpected rendering error", error, info.componentStack);
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main
        role="alert"
        className="min-h-screen flex flex-col items-center justify-center bg-[#EFF5FF] px-4 text-center"
      >
        <h1 className="text-2xl font-semibold text-primary">Something went wrong</h1>
        <p className="mt-2 text-gray max-w-md">
          This page hit an unexpected error. Reloading usually fixes it; if it keeps happening,
          please tell your administrator what you were doing.
        </p>
        <div className="mt-8 flex gap-4">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="py-2 px-6 rounded-md bg-blueState text-white font-medium hover:opacity-[0.8]"
          >
            Reload the page
          </button>
          <a
            href="/"
            className="py-2 px-6 rounded-md border border-blueState text-blueState font-medium hover:opacity-[0.8]"
          >
            Go to the start page
          </a>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
