import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './auth/AuthProvider';
import { useAuth } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPage } from './pages/LoginPage';

const PortalsPage = lazy(() => import('./pages/PortalsPage').then((m) => ({ default: m.PortalsPage })));
const PortalPage = lazy(() => import('./pages/PortalPage').then((m) => ({ default: m.PortalPage })));
const TicketPage = lazy(() => import('./pages/TicketPage').then((m) => ({ default: m.TicketPage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));

function PageFallback() {
  return (
    <div className="boot-screen">
      <span className="spinner-circle" />
      <span>Загружаем страницу…</span>
    </div>
  );
}

function AppRoutes() {
  const { status } = useAuth();

  if (status === 'loading') {
    return (
      <div className="boot-screen">
        <span className="spinner-circle" />
        <span>Проверяем сессию…</span>
      </div>
    );
  }

  if (status === 'anonymous') {
    return <LoginPage />;
  }

  return (
    <Layout>
      <ErrorBoundary resetKey={status}>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<PortalsPage />} />
            <Route path="/portals/:portalId" element={<PortalPage />} />
            <Route path="/portals/:portalId/tickets/:ticketId" element={<TicketPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
