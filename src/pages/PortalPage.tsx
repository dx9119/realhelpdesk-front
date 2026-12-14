import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { apiGet, apiSend } from '../api/client';
import type {
  PageResponse,
  PortalInfoResponse,
  TicketAccessStatus,
  TicketPriority,
  TicketResponse,
  TicketStatus,
} from '../api/types';
import { EmptyState, ErrorBanner, Pagination, PriorityBadge, Spinner, StatusBadge } from '../components/ui';
import { useApiPage } from '../hooks/useApiPage';
import { useFormSubmit } from '../hooks/useFormSubmit';
import { useResource } from '../hooks/useResource';
import { formatDate, priorityLabels, statusLabels } from '../lib/format';
import { parseRouteId } from '../lib/routeId';

const PAGE_SIZE = 15;

const PRIORITIES: TicketPriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE'];
const STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'CLOSED'];

export function PortalPage() {
  const params = useParams();
  const portalId = parseRouteId(params.portalId);
  const navigate = useNavigate();

  const infoId = portalId;
  const info = useResource<PortalInfoResponse>(() => apiGet<PortalInfoResponse>(`/portals/${infoId ?? 0}`), [infoId]);

  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [page, setPage] = useState(0);

  const ticketsPage = useApiPage<PageResponse<TicketResponse>>(
    () => {
      if (portalId === null) {
        return Promise.resolve(null);
      }
      const statusQuery = status ? `&status=${status}` : '';
      return apiGet<PageResponse<TicketResponse>>(
        `/portals/${portalId}/tickets?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc${statusQuery}`,
      ).then(({ data }) => data);
    },
    [portalId, page, status],
  );
  const tickets = ticketsPage.data;
  const loading = portalId === null ? false : ticketsPage.loading;
  const error = ticketsPage.error;

  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [access, setAccess] = useState<TicketAccessStatus>('ALL_USERS');
  const form = useFormSubmit();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (portalId === null) {
      return;
    }
    await form.submit(async () => {
      const { data } = await apiSend<{ id: number }>('POST', `/portals/${portalId}/tickets`, {
        title: title.trim(),
        body: body.trim() || undefined,
        ticketPriority: priority,
        ticketAccessStatus: access,
      });
      setTitle('');
      setBody('');
      setPriority('MEDIUM');
      setFormOpen(false);
      navigate(`/portals/${portalId}/tickets/${data.id}`);
    });
  };

  if (portalId === null) {
    return (
      <div className="page">
        <Link to="/" className="back-link">
          ← Все порталы
        </Link>
        <ErrorBanner message="Некорректный идентификатор портала" />
      </div>
    );
  }

  return (
    <div className="page">
      <Link to="/" className="back-link">
        ← Все порталы
      </Link>

      <div className="page-header">
        <div>
          <h1>{info.data?.namePortal ?? 'Портал'}</h1>
          <p className="muted">{info.data?.description || 'Без описания'}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setFormOpen((open) => !open);
            form.clearError();
          }}
        >
          {formOpen ? 'Отмена' : 'Создать заявку'}
        </button>
      </div>

      {info.error ? <ErrorBanner message={info.error} /> : null}

      {formOpen ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>Новая заявка</h2>
          {form.error ? <ErrorBanner message={form.error} /> : null}
          <label className="field">
            <span>Тема</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={255}
              required
              placeholder="Кратко сформулируйте проблему"
            />
          </label>
          <label className="field">
            <span>Описание</span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={8000}
              rows={4}
              placeholder="Подробности, шаги воспроизведения, ожидаемый результат"
            />
          </label>
          <div className="form-row">
            <label className="field">
              <span>Приоритет</span>
              <select value={priority} onChange={(event) => setPriority(event.target.value as TicketPriority)}>
                {PRIORITIES.map((value) => (
                  <option key={value} value={value}>
                    {priorityLabels[value]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Доступ</span>
              <select value={access} onChange={(event) => setAccess(event.target.value as TicketAccessStatus)}>
                <option value="ALL_USERS">Все пользователи портала</option>
                <option value="CREATOR_AND_PORTAL_USERS">Автор и пользователи портала</option>
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={form.submitting || !title.trim()}>
              {form.submitting ? 'Создание…' : 'Создать заявку'}
            </button>
          </div>
        </form>
      ) : null}

      <div className="toolbar">
        <h2>Заявки</h2>
        <label className="field field-inline">
          <span>Статус</span>
          <select
            value={status}
            onChange={(event) => {
              setPage(0);
              setStatus(event.target.value as TicketStatus | '');
            }}
          >
            <option value="">Все</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {statusLabels[value]}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error ? <ErrorBanner message={error} onRetry={ticketsPage.reload} /> : null}

      {loading ? (
        <Spinner label="Загружаем заявки…" />
      ) : tickets && tickets.content.length > 0 ? (
        <>
          <div className="list card">
            {tickets.content.map((ticket) => (
              <Link key={ticket.id} to={`/portals/${portalId}/tickets/${ticket.id}`} className="list-row">
                <div className="list-row-main">
                  <div className="list-row-title">
                    <span className="mono muted">#{ticket.id}</span>
                    <span>{ticket.title}</span>
                  </div>
                  <div className="list-row-meta muted small">
                    {ticket.authorFullName} · {formatDate(ticket.createdAt)}
                  </div>
                </div>
                <div className="badge-group">
                  <PriorityBadge priority={ticket.ticketPriority} />
                  <StatusBadge status={ticket.ticketStatus} />
                </div>
              </Link>
            ))}
          </div>
          <Pagination
            page={tickets.page}
            totalPages={tickets.totalPages}
            totalElements={tickets.totalElements}
            onChange={setPage}
          />
        </>
      ) : (
        <EmptyState title="Заявок нет" hint="Создайте первую заявку в этом портале." />
      )}
    </div>
  );
}
