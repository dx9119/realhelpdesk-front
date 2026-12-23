import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { apiGet } from '../api/client';
import type { PageResponse, TicketPriority, TicketResponse, TicketStatus } from '../api/types';
import {
  EmptyState,
  ErrorBanner,
  PageHeader,
  Pagination,
  PriorityBadge,
  Spinner,
  StatusBadge,
  Toggle,
} from '../components/ui';
import { useApiPage } from '../hooks/useApiPage';
import { formatDate, priorityLabels, statusLabels } from '../lib/format';
import { buildQuery } from '../lib/query';

const PAGE_SIZE = 15;

const STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'CLOSED'];
const PRIORITIES: TicketPriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE'];
const SORT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'createdAt', label: 'Дата создания' },
  { value: 'title', label: 'Заголовок' },
  { value: 'ticketStatus', label: 'Статус' },
  { value: 'ticketPriority', label: 'Приоритет' },
  { value: 'id', label: 'Номер' },
];

function toIsoBoundary(value: string, endOfDay: boolean): string | undefined {
  if (!value) {
    return undefined;
  }
  const date = new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }
  return date.toISOString();
}

export function TicketsSearchPage() {
  const [searchInput, setSearchInput] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [applied, setApplied] = useState({ search: '', startDate: '', endDate: '' });

  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [mine, setMine] = useState(false);
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);

  const tickets = useApiPage<PageResponse<TicketResponse>>(
    () =>
      apiGet<PageResponse<TicketResponse>>(
        `/tickets${buildQuery({
          search: applied.search,
          startDate: toIsoBoundary(applied.startDate, false),
          endDate: toIsoBoundary(applied.endDate, true),
          status,
          priority,
          mine: mine ? true : undefined,
          page,
          size: PAGE_SIZE,
          sortBy,
          order,
        })}`,
      ).then(({ data }) => data),
    [applied.search, applied.startDate, applied.endDate, status, priority, mine, sortBy, order, page],
  );

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    setApplied({ search: searchInput.trim(), startDate, endDate });
    setPage(0);
  };

  const resetFilters = () => {
    setSearchInput('');
    setStartDate('');
    setEndDate('');
    setStatus('');
    setPriority('');
    setMine(false);
    setSortBy('createdAt');
    setOrder('desc');
    setApplied({ search: '', startDate: '', endDate: '' });
    setPage(0);
  };

  const data = tickets.data;

  return (
    <div className="page">
      <PageHeader
        title="Заявки"
        subtitle="Единый поиск по всем доступным вам порталам."
      />

      <form className="card filter-card" onSubmit={submitSearch}>
        <div className="toolbar toolbar-wrap">
          <div className="toolbar-main">
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              maxLength={50}
              placeholder="Поиск по заголовку и тексту (до 50 символов)"
              aria-label="Поиск заявок"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Найти
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              Сбросить
            </button>
          </div>
        </div>

        <div className="filter-grid">
          <label className="field">
            <span>С даты</span>
            <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <label className="field">
            <span>По дату</span>
            <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label>
          <label className="field">
            <span>Статус</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(0);
              }}
            >
              <option value="">Любой</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {statusLabels[value]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Приоритет</span>
            <select
              value={priority}
              onChange={(event) => {
                setPriority(event.target.value);
                setPage(0);
              }}
            >
              <option value="">Любой</option>
              {PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {priorityLabels[value]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Сортировка</span>
            <select
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value);
                setPage(0);
              }}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Порядок</span>
            <select
              value={order}
              onChange={(event) => {
                setOrder(event.target.value as 'asc' | 'desc');
                setPage(0);
              }}
            >
              <option value="desc">По убыванию</option>
              <option value="asc">По возрастанию</option>
            </select>
          </label>
        </div>

        <Toggle
          checked={mine}
          onChange={(checked) => {
            setMine(checked);
            setPage(0);
          }}
          label="Только мои заявки"
        />
      </form>

      {tickets.error ? <ErrorBanner message={tickets.error} onRetry={tickets.reload} /> : null}

      {tickets.loading ? (
        <Spinner label="Ищем заявки…" />
      ) : data && data.content.length > 0 ? (
        <>
          <div className="list card">
            {data.content.map((ticket) => (
              <Link
                key={ticket.id}
                to={`/portals/${ticket.portalId}/tickets/${ticket.id}`}
                className="list-row"
              >
                <div className="list-row-main">
                  <div className="list-row-title">
                    <span className="mono muted">#{ticket.id}</span>
                    <span>{ticket.title}</span>
                  </div>
                  <div className="list-row-meta muted small">
                    {ticket.portalName} · {ticket.authorFullName} · {formatDate(ticket.createdAt)}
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
            page={data.page}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            onChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          title="Заявок не найдено"
          hint="Измените строку поиска, даты или фильтры."
          action={
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
              Сбросить фильтры
            </button>
          }
        />
      )}
    </div>
  );
}
