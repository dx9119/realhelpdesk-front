import { createContext, useContext } from 'react';

import type { NotificationResponse } from '../api/types';

export interface NotificationsContextValue {
  unread: number;
  lastNotification: NotificationResponse | null;
  refreshUnread: () => Promise<void>;
}

export const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function useNotifications(): NotificationsContextValue {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationsProvider');
  }
  return context;
}
