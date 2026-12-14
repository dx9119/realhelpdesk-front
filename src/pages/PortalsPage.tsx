import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { apiGet, apiSend, errorMessage } from '../api/client';
import type { PageResponse, PortalResponse } from '../api/types';
import { EmptyState, ErrorBanner, Pagination, Spinner } from '../components/ui';
import { formatDate } from '../lib/format';

const PAGE_SIZE = 12;

export function PortalsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [portals, setPortals] = useState<PageResponse<PortalResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiGet<PageResponse<PortalResponse>>(
        `/portals/accessible?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc`,
      );
      setPortals(data);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const { data } = await apiSend<{ id: number }>('POST', '/portals', {
        name: name.trim(),
        description: description.trim() || undefined,
      });
      setName('');
      setDescription('');
      setFormOpen(false);
      navigate(`/portals/${data.id}`);
    } catch (cause) {
      setFormError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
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
            setFormError(null);
          }}
        >
          {formOpen ? 'Отмена' : 'Создать портал'}
        </button>
      </div>

      {formOpen ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>Новый портал</h2>
          {formError ? <ErrorBanner message={formError} /> : null}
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
            <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
              {saving ? 'Создание…' : 'Создать'}
            </button>
          </div>
        </form>
      ) : null}

      {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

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
