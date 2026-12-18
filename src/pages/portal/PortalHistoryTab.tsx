import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';

import { apiGet } from '../../api/client';
import type { PageResponse, PortalHistoryResponse } from '../../api/types';
import { EmptyState, ErrorBanner, Notice, Pagination, Spinner } from '../../components/ui';
import { useApiPage } from '../../hooks/useApiPage';
import { formatDate, historyEventLabel } from '../../lib/format';
import type { PortalOutletContext } from './portalContext';

const PAGE_SIZE = 20;

export function PortalHistoryTab() {
  const { portalId, access } = useOutletContext<PortalOutletContext>();
  const [page, setPage] = useState(0);

  const history = useApiPage<PageResponse<PortalHistoryResponse>>(
    () =>
      apiGet<PageResponse<PortalHistoryResponse>>(
        `/portals/${portalId}/history?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc`,
      ).then(({ data }) => data),
    [portalId, page],
  );

  if (access.loading) {
    return <Spinner label="Проверяем права…" />;
  }

  if (!access.canManage) {
    return <Notice variant="warn">История портала доступна владельцу и доверенным пользователям.</Notice>;
  }

  const data = history.data;

  return (
    <div className="stack">
      <h2>История портала</h2>
      {history.error ? <ErrorBanner message={history.error} onRetry={history.reload} /> : null}

      {history.loading ? (
        <Spinner label="Загружаем историю…" />
      ) : data && data.content.length > 0 ? (
        <>
          <div className="list card">
            {data.content.map((item) => (
              <div key={item.id} className="list-row list-row-column">
                <div className="list-row-main">
                  <div className="list-row-title">
                    <span>{historyEventLabel(item.event)}</span>
                  </div>
                  <div className="list-row-meta muted small">
                    {formatDate(item.createdAt)}
                    {item.actorName ? ` · инициатор: ${item.actorName}` : ''}
                    {item.targetName ? ` · участник: ${item.targetName}` : ''}
                  </div>
                  {item.fieldName || item.oldValue !== null || item.newValue !== null ? (
                    <div className="history-change small">
                      {item.fieldName ? <span className="mono muted">{item.fieldName}: </span> : null}
                      <span>{item.oldValue ?? '—'}</span>
                      <span className="muted"> → </span>
                      <span>{item.newValue ?? '—'}</span>
                    </div>
                  ) : null}
                  {item.reason ? <div className="small">Причина: {item.reason}</div> : null}
                </div>
              </div>
            ))}
          </div>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onChange={setPage}
          />
        </>
      ) : (
        <EmptyState title="Событий пока нет" hint="Здесь появятся изменения портала и передачи владения." />
      )}
    </div>
  );
}
