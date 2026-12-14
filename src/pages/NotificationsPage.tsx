import { useState } from 'react';
import { Link } from 'react-router-dom';

import { apiGet, apiSend, errorMessage } from '../api/client';
import type { NotificationResponse, PageResponse } from '../api/types';
import { EmptyState, ErrorBanner, Pagination, Spinner } from '../components/ui';
import { useApiPage } from '../hooks/useApiPage';
import { formatDate, notificationLabels } from '../lib/format';

const PAGE_SIZE = 20;

export function NotificationsPage() {
  const [page, setPage] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const notifications = useApiPage<PageResponse<NotificationResponse>>(
    () =>
      apiGet<PageResponse<NotificationResponse>>(
        `/notifications?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc&unreadOnly=${unreadOnly}`,
      ).then(({ data }) => data),
    [page, unreadOnly],
  );
  const { data, loading } = notifications;

  const markRead = async (id: number) => {
    setBusy(true);
    setActionError(null);
    try {
      await apiSend<void>('PUT', `/notifications/${id}/read`);
      notifications.reload();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const markAllRead = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await apiSend<void>('PUT', '/notifications/read-all');
      notifications.reload();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Уведомления</h1>
          <p className="muted">События по вашим порталам и заявкам.</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={() => void markAllRead()} disabled={busy}>
          Прочитать все
        </button>
      </div>

      <label className="checkbox">
        <input
          type="checkbox"
          checked={unreadOnly}
          onChange={(event) => {
            setPage(0);
            setUnreadOnly(event.target.checked);
          }}
        />
        <span>Только непрочитанные</span>
      </label>

      {actionError ? <ErrorBanner message={actionError} /> : null}
      {notifications.error ? <ErrorBanner message={notifications.error} onRetry={notifications.reload} /> : null}

      {loading ? (
        <Spinner label="Загружаем уведомления…" />
      ) : data && data.content.length > 0 ? (
        <>
          <div className="list card">
            {data.content.map((item) => {
              const link =
                item.ticketId && item.portalId
                  ? `/portals/${item.portalId}/tickets/${item.ticketId}`
                  : item.portalId
                    ? `/portals/${item.portalId}`
                    : null;
              const content = (
                <>
                  <div className="list-row-main">
                    <div className="list-row-title">
                      {!item.read ? <span className="dot" /> : null}
                      <span>{item.title || notificationLabels[item.event] || item.event}</span>
                    </div>
                    <div className="list-row-meta muted small">
                      {notificationLabels[item.event] ?? item.event} · {formatDate(item.createdAt)}
                    </div>
                  </div>
                  {!item.read ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={busy}
                      onClick={(event) => {
                        event.preventDefault();
                        void markRead(item.id);
                      }}
                    >
                      Прочитано
                    </button>
                  ) : null}
                </>
              );

              return link ? (
                <Link key={item.id} to={link} className={item.read ? 'list-row' : 'list-row list-row-unread'}>
                  {content}
                </Link>
              ) : (
                <div key={item.id} className={item.read ? 'list-row' : 'list-row list-row-unread'}>
                  {content}
                </div>
              );
            })}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} totalElements={data.totalElements} onChange={setPage} />
        </>
      ) : (
        <EmptyState
          title={unreadOnly ? 'Непрочитанных нет' : 'Уведомлений нет'}
          hint="Здесь появятся события по вашим порталам и заявкам."
        />
      )}
    </div>
  );
}
