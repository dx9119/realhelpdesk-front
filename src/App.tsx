import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './auth/AuthProvider';
import { useAuth } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NotificationsProvider } from './notifications/NotificationsProvider';
import { LoginPage } from './pages/LoginPage';
import { ToastProvider } from './toast/ToastProvider';

const PortalsPage = lazy(() => import('./pages/PortalsPage').then((m) => ({ default: m.PortalsPage })));
const PortalLayout = lazy(() => import('./pages/portal/PortalLayout').then((m) => ({ default: m.PortalLayout })));
const PortalTicketsTab = lazy(() =>
  import('./pages/portal/PortalTicketsTab').then((m) => ({ default: m.PortalTicketsTab })),
);
const PortalSettingsTab = lazy(() =>
  import('./pages/portal/PortalSettingsTab').then((m) => ({ default: m.PortalSettingsTab })),
);
const PortalTransferTab = lazy(() =>
  import('./pages/portal/PortalTransferTab').then((m) => ({ default: m.PortalTransferTab })),
);
const PortalHistoryTab = lazy(() =>
  import('./pages/portal/PortalHistoryTab').then((m) => ({ default: m.PortalHistoryTab })),
);
const PortalKnowledgeTab = lazy(() =>
  import('./pages/portal/PortalKnowledgeTab').then((m) => ({ default: m.PortalKnowledgeTab })),
);
const AiAssistantPage = lazy(() =>
  import('./pages/portal/AiAssistantPage').then((m) => ({ default: m.AiAssistantPage })),
);
const TicketsSearchPage = lazy(() =>
  import('./pages/TicketsSearchPage').then((m) => ({ default: m.TicketsSearchPage })),
);
const TicketPage = lazy(() => import('./pages/TicketPage').then((m) => ({ default: m.TicketPage })));
const KnowledgeBasePage = lazy(() =>
  import('./pages/kb/KnowledgeBasePage').then((m) => ({ default: m.KnowledgeBasePage })),
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })),
);
const NotifySettingsPage = lazy(() =>
  import('./pages/NotifySettingsPage').then((m) => ({ default: m.NotifySettingsPage })),
);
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
    <ToastProvider>
      <NotificationsProvider>
        <Layout>
          <ErrorBoundary resetKey={status}>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<PortalsPage />} />
                <Route path="/tickets" element={<TicketsSearchPage />} />
                <Route path="/knowledgebase" element={<KnowledgeBasePage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/notify-settings" element={<NotifySettingsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/portals/:portalId" element={<PortalLayout />}>
                  <Route index element={<PortalTicketsTab />} />
                  <Route path="settings" element={<PortalSettingsTab />} />
                  <Route path="transfer" element={<PortalTransferTab />} />
                  <Route path="history" element={<PortalHistoryTab />} />
                  <Route path="knowledge" element={<PortalKnowledgeTab />} />
                  <Route path="ai" element={<AiAssistantPage />} />
                </Route>
                <Route path="/portals/:portalId/tickets/:ticketId" element={<TicketPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </Layout>
      </NotificationsProvider>
    </ToastProvider>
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
