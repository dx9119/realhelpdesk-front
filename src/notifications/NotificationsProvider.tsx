import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { apiGet } from '../api/client';
import { openNotificationStream, waitForNotifications } from '../api/notifications';
import type { NotificationResponse, PageResponse } from '../api/types';
import { NotificationsContext, type NotificationsContextValue } from './NotificationsContext';

/**
 * Единая подписка на оповещения: счётчик непрочитанных и живой канал.
 * Основной канал — SSE через fetch (нужен заголовок Authorization),
 * при недоступности потока — long polling /notifications/wait.
 */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [unread, setUnread] = useState(0);
  const [lastNotification, setLastNotification] = useState<NotificationResponse | null>(null);
  const cursor = useRef(0);

  const refreshUnread = useCallback(async () => {
    try {
      const { data } = await apiGet<{ count: number }>('/notifications/unread-count');
      setUnread(data.count);
    } catch {
      // Счётчик необязателен для работы интерфейса.
    }
  }, []);

  const handleNotification = useCallback((notification: NotificationResponse) => {
    cursor.current = Math.max(cursor.current, notification.id);
    setLastNotification(notification);
    if (!notification.read) {
      setUnread((previous) => previous + 1);
    }
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    let stopped = false;
    let fallback = false;

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, ms);
        const onAbort = () => {
          window.clearTimeout(timer);
          resolve();
        };
        if (abort.signal.aborted) {
          onAbort();
        } else {
          abort.signal.addEventListener('abort', onAbort, { once: true });
        }
      });

    const run = async () => {
      await refreshUnread();
      try {
        const { data } = await apiGet<PageResponse<NotificationResponse>>(
          '/notifications?page=0&size=1&sortBy=createdAt&order=desc',
          { signal: abort.signal },
        );
        if (data.content.length > 0) {
          cursor.current = data.content[0].id;
        }
      } catch {
        // Если последнее оповещение не получено — начнём с нуля, backfill безопасен.
      }
      if (stopped) {
        return;
      }

      while (!stopped && !abort.signal.aborted) {
        try {
          if (!fallback) {
            await openNotificationStream(cursor.current, handleNotification, abort.signal);
            // Штатное закрытие канала сервером (30 минут) — переподключаемся.
          } else {
            const items = await waitForNotifications(cursor.current, abort.signal);
            for (const item of items) {
              handleNotification(item);
            }
          }
        } catch {
          if (stopped || abort.signal.aborted) {
            break;
          }
          if (!fallback) {
            fallback = true;
            continue;
          }
          await sleep(3000);
        }
      }
    };

    void run();

    return () => {
      stopped = true;
      abort.abort();
    };
  }, [handleNotification, refreshUnread]);

  const value = useMemo<NotificationsContextValue>(
    () => ({ unread, lastNotification, refreshUnread }),
    [unread, lastNotification, refreshUnread],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}
