import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';

import { apiGet } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { initials } from '../lib/format';

export function Layout({ children }: { children: ReactNode }) {
  const { fullName, username, logout } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data } = await apiGet<{ count: number }>('/notifications/unread-count');
        if (active) {
          setUnread(data.count);
        }
      } catch {
        // счётчик необязателен для работы интерфейса
      }
    };
    void load();
    const timer = window.setInterval(load, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  const displayName = fullName || username || 'Пользователь';

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <Link className="brand" to="/">
            <span className="brand-mark">RH</span>
            <span className="brand-name">RealHelpDesk</span>
          </Link>

          <nav className="nav-links">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Порталы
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
