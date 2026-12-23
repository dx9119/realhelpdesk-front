import { useEffect, useRef, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

import { useAuth } from '../auth/AuthContext';
import { notificationEventLabel, initials } from '../lib/format';
import { useNotifications } from '../notifications/NotificationsContext';
import { useToast } from '../toast/ToastContext';
import { ThemeToggle } from './ThemeToggle';

export function Layout({ children }: { children: ReactNode }) {
  const { fullName, username, logout } = useAuth();
  const { unread, lastNotification } = useNotifications();
  const { notify } = useToast();
  const location = useLocation();
  const lastShown = useRef<number | null>(null);

  useEffect(() => {
    if (!lastNotification || lastNotification.id === lastShown.current) {
      return;
    }
    lastShown.current = lastNotification.id;
    if (location.pathname !== '/notifications') {
      notify(lastNotification.title || notificationEventLabel(lastNotification.event), 'info');
    }
  }, [lastNotification, location.pathname, notify]);

  const displayName = fullName || username || 'Пользователь';

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <Link className="brand" to="/">
            <span className="brand-mark">RH</span>
            <span className="brand-name">RealHelpDesk</span>
          </Link>

          <nav className="nav-links" aria-label="Основная навигация">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Порталы
            </NavLink>
            <NavLink to="/tickets" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Заявки
            </NavLink>
            <NavLink to="/knowledgebase" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              База знаний
            </NavLink>
            <NavLink
              to="/notifications"
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              Уведомления
              {unread > 0 ? <span className="nav-badge">{unread > 99 ? '99+' : unread}</span> : null}
            </NavLink>
            <NavLink to="/profile" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Профиль
            </NavLink>
          </nav>

          <div className="navbar-user">
            <span className="avatar" title={displayName}>
              {initials(fullName, username)}
            </span>
            <span className="navbar-username">{displayName}</span>
            <ThemeToggle />
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="container">{children}</main>
    </div>
  );
}
