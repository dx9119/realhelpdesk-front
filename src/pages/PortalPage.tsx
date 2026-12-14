import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { apiGet, apiSend, errorMessage } from '../api/client';
import type {
  PageResponse,
  PortalInfoResponse,
  TicketAccessStatus,
  TicketPriority,
  TicketResponse,
  TicketStatus,
} from '../api/types';
import { EmptyState, ErrorBanner, Pagination, PriorityBadge, Spinner, StatusBadge } from '../components/ui';
import { formatDate, priorityLabels, statusLabels } from '../lib/format';
import { parseRouteId } from '../lib/routeId';

const PAGE_SIZE = 15;

const PRIORITIES: TicketPriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE'];
const STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'CLOSED'];

export function PortalPage() {
  const params = useParams();
  const portalId = parseRouteId(params.portalId);
  const navigate = useNavigate();

  const [info, setInfo] = useState<PortalInfoResponse | null>(null);
  const [infoError, setInfoError] = useState<string | null>(null);

  const [status, setStatus] = useState<TicketStatus | ''>('');
  const [page, setPage] = useState(0);
  const [tickets, setTickets] = useState<PageResponse<TicketResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('MEDIUM');
  const [access, setAccess] = useState<TicketAccessStatus>('ALL_USERS');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (portalId === null) {
      return;
    }
    let active = true;
    setInfoError(null);
    apiGet<PortalInfoResponse>(`/portals/${portalId}`)
      .then(({ data }) => {
        if (active) {
          setInfo(data);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setInfoError(errorMessage(cause));
        }
      });
    return () => {
      active = false;
    };
  }, [portalId]);

  const loadTickets = useCallback(async () => {
    if (portalId === null) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const statusQuery = status ? `&status=${status}` : '';
      const { data } = await apiGet<PageResponse<TicketResponse>>(
        `/portals/${portalId}/tickets?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc${statusQuery}`,
      );
      setTickets(data);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [portalId, page, status]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (portalId === null) {
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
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
    } catch (cause) {
      setFormError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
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
          <h1>{info?.namePortal ?? 'Портал'}</h1>
          <p className="muted">{info?.description || 'Без описания'}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setFormOpen((open) => !open);
            setFormError(null);
          }}
        >
          {formOpen ? 'Отмена' : 'Создать заявку'}
        </button>
      </div>

      {infoError ? <ErrorBanner message={infoError} /> : null}

      {formOpen ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>Новая заявка</h2>
          {formError ? <ErrorBanner message={formError} /> : null}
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
            <button type="submit" className="btn btn-primary" disabled={saving || !title.trim()}>
              {saving ? 'Создание…' : 'Создать заявку'}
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

      {error ? <ErrorBanner message={error} onRetry={() => void loadTickets()} /> : null}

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
