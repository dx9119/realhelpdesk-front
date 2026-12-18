import { useState } from 'react';

import { apiGet } from '../../../api/client';
import type { AiActivityLogResponse, AiSettingsHistoryResponse, PageResponse } from '../../../api/types';
import { Badge, EmptyState, ErrorBanner, Pagination, SectionTitle, Spinner, Tabs } from '../../../components/ui';
import { useApiPage } from '../../../hooks/useApiPage';
import { activityOperationLabels, activityStatusLabels, formatDate } from '../../../lib/format';

const PAGE_SIZE = 15;

type HistoryTab = 'settings' | 'activity';

export function AiHistorySection({ portalId }: { portalId: number }) {
  const base = `/portals/${portalId}/ai-assistant`;
  const [tab, setTab] = useState<HistoryTab>('settings');
  const [page, setPage] = useState(0);

  const settingsHistory = useApiPage<PageResponse<AiSettingsHistoryResponse>>(
    () =>
      tab === 'settings'
        ? apiGet<PageResponse<AiSettingsHistoryResponse>>(
            `${base}/settings-history?page=${page}&size=${PAGE_SIZE}&sortBy=changedAt&order=desc`,
          ).then(({ data }) => data)
        : Promise.resolve(null),
    [base, tab, page],
  );

  const activityLog = useApiPage<PageResponse<AiActivityLogResponse>>(
    () =>
      tab === 'activity'
        ? apiGet<PageResponse<AiActivityLogResponse>>(
            `${base}/activity-log?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc`,
          ).then(({ data }) => data)
        : Promise.resolve(null),
    [base, tab, page],
  );

  const current = tab === 'settings' ? settingsHistory : activityLog;

  return (
    <div className="stack">
      <SectionTitle title="Журналы ИИ-ассистента" />
      <Tabs
        items={[
          { id: 'settings', label: 'История настроек' },
          { id: 'activity', label: 'Журнал активности' },
        ]}
        active={tab}
        onChange={(id) => {
          setTab(id as HistoryTab);
          setPage(0);
        }}
      />

      {current.error ? <ErrorBanner message={current.error} onRetry={current.reload} /> : null}

      {current.loading ? (
        <Spinner label="Загружаем журнал…" />
      ) : tab === 'settings' ? (
        settingsHistory.data && settingsHistory.data.content.length > 0 ? (
          <>
            <div className="list card">
              {settingsHistory.data.content.map((item) => (
                <div key={item.id} className="list-row list-row-wrap">
                  <div className="list-row-column">
                    <strong>{item.fieldName}</strong>
                    <div className="history-change">
                      <span className="history-old">{item.oldValue ?? '—'}</span>
                      <span className="muted"> → </span>
                      <span className="history-new">{item.newValue ?? '—'}</span>
                    </div>
                  </div>
                  <span className="muted small">
                    {formatDate(item.changedAt)}
                    {item.actorId ? ` · пользователь #${item.actorId}` : ''}
                  </span>
                </div>
              ))}
            </div>
            <Pagination
              page={settingsHistory.data.page}
              totalPages={settingsHistory.data.totalPages}
              totalElements={settingsHistory.data.totalElements}
              onChange={setPage}
            />
          </>
        ) : (
          <EmptyState title="Изменений настроек нет" hint="Здесь появятся все изменения конфигурации ассистента." />
        )
      ) : activityLog.data && activityLog.data.content.length > 0 ? (
        <>
          <div className="list-stack">
            {activityLog.data.content.map((entry) => (
              <details key={entry.id} className="card ai-log-entry">
                <summary>
                  <span className="inline-actions">
                    <Badge tone={entry.status === 'SUCCESS' ? 'ok' : entry.status === 'FAILED' ? 'danger' : 'warn'}>
                      {activityStatusLabels[entry.status]}
                    </Badge>
                    <strong>{activityOperationLabels[entry.operation]}</strong>
                    <span className="muted small">
                      {formatDate(entry.createdAt)}
                      {entry.ticketId ? ` · заявка #${entry.ticketId}` : ''}
                      {entry.model ? ` · ${entry.model}` : ''}
                    </span>
                  </span>
                </summary>
                <div className="ai-log-body">
                  {entry.errorMessage ? <ErrorBanner message={entry.errorMessage} /> : null}
                  <div className="meta-row">
                    {entry.totalTokens !== null ? (
                      <span className="muted small">
                        Токены: {entry.promptTokens ?? '—'} / {entry.completionTokens ?? '—'} / {entry.totalTokens}
                      </span>
                    ) : null}
                    {entry.durationMs !== null ? <span className="muted small">{entry.durationMs} мс</span> : null}
                    {entry.actorId ? <span className="muted small">пользователь #{entry.actorId}</span> : null}
                  </div>
                  {entry.callParams ? (
                    <div>
                      <span className="muted small">Параметры вызова</span>
                      <pre className="ai-pre">{entry.callParams}</pre>
                    </div>
                  ) : null}
                  {entry.prompt ? (
                    <div>
                      <span className="muted small">Промт</span>
                      <pre className="ai-pre">{entry.prompt}</pre>
                    </div>
                  ) : null}
                  {entry.response ? (
                    <div>
                      <span className="muted small">Ответ</span>
                      <pre className="ai-pre">{entry.response}</pre>
                    </div>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
          <Pagination
            page={activityLog.data.page}
            totalPages={activityLog.data.totalPages}
            totalElements={activityLog.data.totalElements}
            onChange={setPage}
          />
        </>
      ) : (
        <EmptyState title="Записей нет" hint="Здесь появится журнал вызовов ИИ-ассистента." />
      )}
    </div>
  );
}
