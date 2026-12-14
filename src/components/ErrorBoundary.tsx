import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Ключ сброса: смена значения (например, pathname) очищает ошибку. */
  resetKey?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Ловит ошибки рендера на уровне маршрута, чтобы одно падение не оставляло
 * пользователя перед пустым экраном.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(previous: ErrorBoundaryProps): void {
    if (this.state.error && previous.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  override render(): ReactNode {
    const { error } = this.state;
    if (error) {
      return (
        <div className="page">
          <div className="error-banner" role="alert">
            <span>
              Произошла ошибка: {error.message || 'неизвестная причина'}. Попробуйте обновить страницу.
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.location.reload()}>
              Обновить
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
