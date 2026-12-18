import { useState } from 'react';
import { Link } from 'react-router-dom';

import { apiGet } from '../../../api/client';
import type { AiDraftStatus, AiReplyDraftResponse, PageResponse } from '../../../api/types';
import { EmptyState, ErrorBanner, Pagination, SectionTitle, Spinner } from '../../../components/ui';
import { useApiPage } from '../../../hooks/useApiPage';
import { draftStatusLabels } from '../../../lib/format';
import { DraftCard } from '../../ticket/DraftCard';

const PAGE_SIZE = 10;
const STATUSES: AiDraftStatus[] = ['DRAFT', 'EDITED', 'SENT', 'REJECTED'];

export function AiDraftsSection({ portalId }: { portalId: number }) {
  const base = `/portals/${portalId}/ai-assistant`;
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);

  const drafts = useApiPage<PageResponse<AiReplyDraftResponse>>(
    () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('size', String(PAGE_SIZE));
      params.set('sortBy', 'createdAt');
      params.set('order', 'desc');
      if (status) {
        params.set('status', status);
      }
      return apiGet<PageResponse<AiReplyDraftResponse>>(`${base}/reply-drafts?${params.toString()}`).then(
        ({ data }) => data,
      );
    },
    [base, status, page],
  );

  return (
    <div className="stack">
      <SectionTitle
        title="Черновики ответов"
        actions={
          <label className="field field-inline">
            <span>Статус</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(0);
              }}
            >
              <option value="">Все</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {draftStatusLabels[value]}
                </option>
              ))}
            </select>
          </label>
        }
      />

      {drafts.error ? <ErrorBanner message={drafts.error} onRetry={drafts.reload} /> : null}

      {drafts.loading ? (
        <Spinner label="Загружаем черновики…" />
      ) : drafts.data && drafts.data.content.length > 0 ? (
        <>
          <div className="list-stack">
            {drafts.data.content.map((draft) => (
              <div key={draft.id} className="stack">
                <DraftCard
                  draft={draft}
                  base={base}
                  onChanged={() => drafts.reload()}
                  onSent={() => drafts.reload()}
                />
                <Link to={`/portals/${portalId}/tickets/${draft.ticketId}`} className="back-link">
                  Открыть заявку #{draft.ticketId}
                </Link>
              </div>
            ))}
          </div>
          <Pagination
            page={drafts.data.page}
            totalPages={drafts.data.totalPages}
            totalElements={drafts.data.totalElements}
            onChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          title="Черновиков нет"
          hint="Сгенерируйте черновик на странице заявки — он появится здесь."
        />
      )}
    </div>
  );
}
