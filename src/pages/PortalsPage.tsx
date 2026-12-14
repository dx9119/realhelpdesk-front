import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { apiGet, apiSend } from '../api/client';
import type { PageResponse, PortalResponse } from '../api/types';
import { EmptyState, ErrorBanner, Pagination, Spinner } from '../components/ui';
import { useApiPage } from '../hooks/useApiPage';
import { useFormSubmit } from '../hooks/useFormSubmit';
import { formatDate } from '../lib/format';

const PAGE_SIZE = 12;

export function PortalsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);

  const { data: portals, loading, error, reload } = useApiPage<PageResponse<PortalResponse>>(
    () =>
      apiGet<PageResponse<PortalResponse>>(
        `/portals/accessible?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc`,
      ).then(({ data }) => data),
    [page],
  );

  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const form = useFormSubmit();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await form.submit(async () => {
      const { data } = await apiSend<{ id: number }>('POST', '/portals', {
        name: name.trim(),
        description: description.trim() || undefined,
      });
      setName('');
      setDescription('');
      setFormOpen(false);
      navigate(`/portals/${data.id}`);
    });
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Порталы</h1>
          <p className="muted">Доступные вам порталы: собственные, доверенные и публичные.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setFormOpen((open) => !open);
            form.clearError();
          }}
        >
          {formOpen ? 'Отмена' : 'Создать портал'}
        </button>
      </div>

      {formOpen ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>Новый портал</h2>
          {form.error ? <ErrorBanner message={form.error} /> : null}
          <label className="field">
            <span>Название</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={255}
              required
              placeholder="Например, Поддержка клиентов"
            />
          </label>
          <label className="field">
            <span>Описание</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={2500}
              rows={3}
              placeholder="Кратко о назначении портала"
            />
          </label>
          <p className="hint">Создание портала требует подтверждённого email.</p>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={form.submitting || !name.trim()}>
              {form.submitting ? 'Создание…' : 'Создать'}
            </button>
          </div>
        </form>
      ) : null}

      {error ? <ErrorBanner message={error} onRetry={reload} /> : null}

      {loading ? (
        <Spinner label="Загружаем порталы…" />
      ) : portals && portals.content.length > 0 ? (
        <>
          <div className="card-grid">
            {portals.content.map((portal) => (
              <Link key={portal.id} to={`/portals/${portal.id}`} className="portal-card">
                <div className="portal-card-head">
                  <span className="portal-icon">{portal.name.slice(0, 1).toUpperCase()}</span>
                  <span className="muted small">#{portal.id}</span>
                </div>
                <h3>{portal.name}</h3>
                <p className="muted portal-description">{portal.description || 'Без описания'}</p>
                <span className="muted small">Создан {formatDate(portal.createdAt)}</span>
              </Link>
            ))}
          </div>
          <Pagination
            page={portals.page}
            totalPages={portals.totalPages}
            totalElements={portals.totalElements}
            onChange={setPage}
          />
        </>
      ) : (
        <EmptyState
          title="Порталов пока нет"
          hint="Создайте первый портал или попросите владельца добавить вас в участники."
        />
      )}
    </div>
  );
}
