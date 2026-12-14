import { useAuth } from '../auth/AuthContext';

export function LoginPage() {
  const { login } = useAuth();

  return (
    <div className="login-screen">
      <div className="login-card">
        <span className="brand-mark brand-mark-lg">RH</span>
        <h1>RealHelpDesk</h1>
        <p className="muted">
          Система управления заявками. Войдите через Keycloak, чтобы работать с порталами, заявками и
          уведомлениями.
        </p>
        <button type="button" className="btn btn-primary btn-block" onClick={login}>
          Войти через Keycloak
        </button>
        <p className="login-hint">
          Токены выпускает Keycloak. Учётная запись и роли хранятся в базе API.
        </p>
      </div>
    </div>
  );
}
