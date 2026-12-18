import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { apiGet, apiSend, errorMessage } from '../api/client';
import type { DeleteResult, PageResponse, PortalResponse } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { EmptyState, ErrorBanner, Notice, PageHeader, Pagination, Spinner, Tabs } from '../components/ui';
import { useApiPage } from '../hooks/useApiPage';
import { useFormSubmit } from '../hooks/useFormSubmit';
import { formatDate } from '../lib/format';
import { useToast } from '../toast/ToastContext';

const PAGE_SIZE = 12;

type PortalsTab = 'accessible' | 'mine';

export function PortalsPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<PortalsTab>('accessible');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const emailVerified = profile ? profile.emailVerified : true;

  const { data: portals, loading, error, reload } = useApiPage<PageResponse<PortalResponse>>(
    () =>
      apiGet<PageResponse<PortalResponse>>(
        `${tab === 'accessible' ? '/portals/accessible' : '/portals'}?page=${page}&size=${PAGE_SIZE}&sortBy=createdAt&order=desc`,
      ).then(({ data }) => data),
    [tab, page],
  );

  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const form = useFormSubmit();

  const switchTab = (next: PortalsTab) => {
    setTab(next);
    setPage(0);
    setSelected(new Set());
    setActionError(null);
  };

  const toggleSelected = (id: number) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    if (!portals) {
      return;
    }
    setSelected(new Set(portals.content.map((portal) => portal.id)));
  };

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
      notify('Портал создан', 'ok');
      navigate(`/portals/${data.id}`);
    });
  };

  const bulkDelete = async () => {
    if (selected.size === 0) {
      return;
    }
    if (!window.confirm(`Удалить выбранные порталы (${selected.size})?`)) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      const { data } = await apiSend<DeleteResult>('POST', '/portals/bulk-delete', { ids: [...selected] });
      notify(`Удалено порталов: ${data.count}`, 'ok');
      setSelected(new Set());
      reload();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Порталы"
        subtitle="Доступные вам порталы: собственные, доверенные и публичные."
        actions={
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
        }
      />

      {formOpen ? (
        <form className="card form-card" onSubmit={submit}>
          <h2>Новый портал</h2>
          {form.error ? <ErrorBanner message={form.error} /> : null}
          {!emailVerified ? (
            <Notice variant="warn">
              Создание портала требует подтверждённого email.{' '}
              <Link to="/notify-settings">Подтвердить адрес</Link>.
            </Notice>
          ) : null}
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
          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={form.submitting || !name.trim() || !emailVerified}
            >
              {form.submitting ? 'Создание…' : 'Создать'}
            </button>
          </div>
        </form>
      ) : null}

      <div className="toolbar toolbar-wrap">
        <Tabs
          items={[
            { id: 'accessible', label: 'Доступные' },
            { id: 'mine', label: 'Мои' },
          ]}
          active={tab}
          onChange={(id) => switchTab(id as PortalsTab)}
        />
        {tab === 'mine' && selected.size > 0 ? (
          <div className="inline-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={selectAll}>
              Выделить все
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>
              Снять выделение
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={deleting}
              onClick={() => void bulkDelete()}
            >
              {deleting ? 'Удаление…' : `Удалить выбранные (${selected.size})`}
            </button>
          </div>
        ) : null}
      </div>

      {actionError ? <ErrorBanner message={actionError} /> : null}
      {error ? <ErrorBanner message={error} onRetry={reload} /> : null}

      {loading ? (
        <Spinner label="Загружаем порталы…" />
      ) : portals && portals.content.length > 0 ? (
        <>
          <div className="card-grid">
            {portals.content.map((portal) => (
              <div key={portal.id} className="portal-card-wrapper">
                {tab === 'mine' ? (
                  <label className="portal-select" title="Выбрать портал">
                    <input
                      type="checkbox"
                      checked={selected.has(portal.id)}
                      onChange={() => toggleSelected(portal.id)}
                      aria-label={`Выбрать портал ${portal.name}`}
                    />
                  </label>
                ) : null}
                <Link to={`/portals/${portal.id}`} className="portal-card">
                  <div className="portal-card-head">
                    <span className="portal-icon">{portal.name.slice(0, 1).toUpperCase()}</span>
                    <span className="muted small">#{portal.id}</span>
                  </div>
                  <h3>{portal.name}</h3>
                  <p className="muted portal-description">{portal.description || 'Без описания'}</p>
                  <span className="muted small">Создан {formatDate(portal.createdAt)}</span>
                </Link>
              </div>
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
          title={tab === 'mine' ? 'Собственных порталов нет' : 'Порталов пока нет'}
          hint="Создайте первый портал или попросите владельца добавить вас в участники."
        />
      )}
    </div>
  );
}
