import { Component } from "react";
import i18n from "../../i18n";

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
    // a class component: the translation function itself, not the hook
    const { t } = i18n;
    return (
      <main
        role="alert"
        className="min-h-screen flex flex-col items-center justify-center bg-page px-4 text-center"
      >
        <h1 className="text-2xl font-semibold text-primary">{t("Something went wrong")}</h1>
        <p className="mt-2 text-gray max-w-md">
          {t(
            "This page hit an unexpected error. Reloading usually fixes it; if it keeps happening, please tell your administrator what you were doing."
          )}
        </p>
        <div className="mt-8 flex gap-4">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="py-2 px-6 rounded-md bg-blueState text-white font-medium hover:opacity-[0.8]"
          >
            {t("Reload the page")}
          </button>
          <a
            href="/"
            className="py-2 px-6 rounded-md border border-blueState text-link font-medium hover:opacity-[0.8]"
          >
            {t("Go to the start page")}
          </a>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
