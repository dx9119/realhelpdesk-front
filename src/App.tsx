import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AuthProvider } from './auth/AuthProvider';
import { useAuth } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { PortalPage } from './pages/PortalPage';
import { PortalsPage } from './pages/PortalsPage';
import { ProfilePage } from './pages/ProfilePage';
import { TicketPage } from './pages/TicketPage';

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
      <Routes>
        <Route path="/" element={<PortalsPage />} />
        <Route path="/portals/:portalId" element={<PortalPage />} />
        <Route path="/portals/:portalId/tickets/:ticketId" element={<TicketPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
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
