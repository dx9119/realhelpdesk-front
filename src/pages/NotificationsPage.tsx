import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiGet, apiSend, errorMessage } from '../api/client';
import type { NotificationResponse, PageResponse } from '../api/types';
import { EmptyState, ErrorBanner, Pagination, Spinner } from '../components/ui';
import { formatDate, notificationLabels } from '../lib/format';

const PAGE_SIZE = 20;

export function NotificationsPage() {
  const [page, setPage] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [data, setData] = useState<PageResponse<NotificationResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiGet<PageResponse<NotificationResponse>>(
        `/notifications?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc&unreadOnly=${unreadOnly}`,
      );
      setData(result.data);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  const markRead = async (id: number) => {
    setBusy(true);
    setError(null);
    try {
      await apiSend<void>('PUT', `/notifications/${id}/read`);
      await load();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const markAllRead = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiSend<void>('PUT', '/notifications/read-all');
      await load();
    } catch (cause) {
      setError(errorMessage(cause));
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

      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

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
