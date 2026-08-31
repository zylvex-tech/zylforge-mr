import { Component, type ErrorInfo, type ReactNode } from "react";

// Application-wide error boundary. A render error anywhere inside the shell is
// caught here instead of tearing down the whole WebView. The fallback offers a
// real recovery path (reload) and keeps the error visible for diagnostics —
// it never pretends the failure did not happen.

type ErrorBoundaryProps = {
  children: ReactNode;
  /** Optional label used in the fallback heading (e.g. "the engineering surface"). */
  label?: string;
};

type ErrorBoundaryState = {
  error: Error | null;
};

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // The boundary logs the real error to the console for diagnostics; the
    // fallback UI also shows a sanitised summary to the user.
    console.error("[ErrorBoundary] render failure:", error, info.componentStack);
  }

  private handleReload = (): void => {
    this.setState({ error: null });
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.error) {
      const message = this.state.error.message || String(this.state.error);
      return (
        <div className="error-boundary" role="alert">
          <div className="error-boundary-card">
            <span className="error-boundary-kicker">ZylForge</span>
            <h1>Something failed to render</h1>
            <p>
              {this.props.label ?? "This surface"} hit an unexpected error and could not be
              drawn. Your local data is not affected.
            </p>
            <pre className="error-boundary-message">{message}</pre>
            <div className="error-boundary-actions">
              <button type="button" className="btn primary" onClick={this.handleReload}>
                Reload application
              </button>
            </div>
            <p className="error-boundary-note">
              If this keeps happening, open Help → Diagnostics to inspect the runtime.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
