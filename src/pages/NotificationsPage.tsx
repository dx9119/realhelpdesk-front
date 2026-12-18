import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { apiGet, apiSend, errorMessage } from '../api/client';
import {
  NOTIFICATION_EVENTS,
  type NotificationEvent,
  type NotificationPreferencesResponse,
  type NotificationResponse,
  type PageResponse,
} from '../api/types';
import { EmptyState, ErrorBanner, Notice, PageHeader, Pagination, Spinner, Tabs, Toggle } from '../components/ui';
import { useApiPage } from '../hooks/useApiPage';
import { formatDate, notificationLabels } from '../lib/format';
import { useNotifications } from '../notifications/NotificationsContext';
import { useToast } from '../toast/ToastContext';

const PAGE_SIZE = 20;

type NotificationsTab = 'feed' | 'preferences';

export function NotificationsPage() {
  const { notify } = useToast();
  const { refreshUnread } = useNotifications();
  const [tab, setTab] = useState<NotificationsTab>('feed');

  const [page, setPage] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const notifications = useApiPage<PageResponse<NotificationResponse>>(
    () =>
      tab === 'feed'
        ? apiGet<PageResponse<NotificationResponse>>(
            `/notifications?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc&unreadOnly=${unreadOnly}`,
          ).then(({ data }) => data)
        : Promise.resolve(null),
    [tab, page, unreadOnly],
  );
  const { data, loading } = notifications;

  const preferences = useApiPage<NotificationPreferencesResponse>(
    () =>
      tab === 'preferences'
        ? apiGet<NotificationPreferencesResponse>('/notifications/preferences').then(({ data: prefs }) => prefs)
        : Promise.resolve(null),
    [tab],
  );

  const [events, setEvents] = useState<NotificationEvent[]>([]);
  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [repeatInterval, setRepeatInterval] = useState('60');
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  useEffect(() => {
    if (preferences.data) {
      setEvents(preferences.data.events);
      setRepeatEnabled(preferences.data.repeatEnabled);
      setRepeatInterval(String(preferences.data.repeatIntervalMinutes));
    }
  }, [preferences.data]);

  const toggleEvent = (event: NotificationEvent, checked: boolean) => {
    setEvents((current) => (checked ? [...new Set([...current, event])] : current.filter((item) => item !== event)));
  };

  const savePreferences = async () => {
    if (events.length === 0) {
      setPrefsError('Выберите хотя бы одно событие');
      return;
    }
    const interval = Number(repeatInterval);
    if (repeatEnabled && (!Number.isInteger(interval) || interval < 1 || interval > 10080)) {
      setPrefsError('Интервал повтора должен быть от 1 до 10080 минут');
      return;
    }
    setPrefsSaving(true);
    setPrefsError(null);
    try {
      await apiSend<NotificationPreferencesResponse>('PUT', '/notifications/preferences', {
        events,
        repeatEnabled,
        repeatIntervalMinutes: Number.isInteger(interval) ? interval : 60,
      });
      notify('Настройки уведомлений сохранены', 'ok');
      preferences.reload();
    } catch (cause) {
      setPrefsError(errorMessage(cause));
    } finally {
      setPrefsSaving(false);
    }
  };

  const markRead = async (id: number) => {
    setBusy(true);
    setActionError(null);
    try {
      await apiSend<void>('PUT', `/notifications/${id}/read`);
      notifications.reload();
      void refreshUnread();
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
      void refreshUnread();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Уведомления"
        subtitle="События по вашим порталам и заявкам."
        actions={
          <Link to="/notify-settings" className="btn btn-ghost">
            Email и подтверждение адреса
          </Link>
        }
      />

      <Tabs
        items={[
          { id: 'feed', label: 'Лента' },
          { id: 'preferences', label: 'Настройки' },
        ]}
        active={tab}
        onChange={(id) => {
          setTab(id as NotificationsTab);
          setActionError(null);
          setPrefsError(null);
        }}
      />

      {tab === 'feed' ? (
        <div className="stack">
          <div className="toolbar toolbar-wrap">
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
            <button type="button" className="btn btn-ghost" onClick={() => void markAllRead()} disabled={busy}>
              Прочитать все
            </button>
          </div>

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
      ) : (
        <div className="stack">
          {preferences.loading ? (
            <Spinner label="Загружаем настройки…" />
          ) : preferences.error ? (
            <ErrorBanner message={preferences.error} onRetry={preferences.reload} />
          ) : (
            <>
              <Notice>
                Настройки ИИ-оповещений по каждому порталу — на вкладке «Мои оповещения» в ИИ-ассистенте портала.
              </Notice>
              {prefsError ? <ErrorBanner message={prefsError} /> : null}

              <div className="card form-card">
                <h2>События in-app уведомлений</h2>
                <div className="checkbox-grid">
                  {NOTIFICATION_EVENTS.map((event) => (
                    <label key={event} className="checkbox">
                      <input
                        type="checkbox"
                        checked={events.includes(event)}
                        onChange={(changeEvent) => toggleEvent(event, changeEvent.target.checked)}
                      />
                      <span>{notificationLabels[event]}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="card form-card">
                <h2>Повторные напоминания</h2>
                <Toggle
                  checked={repeatEnabled}
                  onChange={setRepeatEnabled}
                  label="Повторять непрочитанные уведомления"
                  hint="Напоминание приходит, пока уведомление не прочитано."
                />
                {repeatEnabled ? (
                  <label className="field">
                    <span>Интервал повтора, минут (1–10080)</span>
                    <input
                      type="number"
                      min={1}
                      max={10080}
                      value={repeatInterval}
                      onChange={(event) => setRepeatInterval(event.target.value)}
                      required
                    />
                  </label>
                ) : null}
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={prefsSaving || events.length === 0}
                  onClick={() => void savePreferences()}
                >
                  {prefsSaving ? 'Сохранение…' : 'Сохранить настройки'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
