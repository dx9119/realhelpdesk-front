import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';

import { apiSend, errorMessage } from '../../api/client';
import type { DeleteResult, PortalInfoResponse, PortalSettingsResponse, PortalUser } from '../../api/types';
import { ErrorBanner, Notice, Spinner, Toggle } from '../../components/ui';
import { useFormSubmit } from '../../hooks/useFormSubmit';
import { useToast } from '../../toast/ToastContext';
import type { PortalOutletContext } from './portalContext';

function userDisplayName(user: PortalUser): string {
  const parts = [user.lastName, user.firstName, user.middleName].filter((part) => part && part.trim());
  return parts.length > 0 ? parts.join(' ') : user.email;
}

export function PortalSettingsTab() {
  const { portalId, info, infoEtag, reloadInfo, updateInfoEtag, access } = useOutletContext<PortalOutletContext>();
  const navigate = useNavigate();
  const { notify } = useToast();

  const [name, setName] = useState(info?.namePortal ?? '');
  const [description, setDescription] = useState(info?.description ?? '');
  const [saved, setSaved] = useState(false);
  const form = useFormSubmit();

  useEffect(() => {
    setName(info?.namePortal ?? '');
    setDescription(info?.description ?? '');
  }, [info?.id, info?.version, info?.namePortal, info?.description]);

  const [users, setUsers] = useState<PortalUser[]>([]);
  useEffect(() => {
    if (access.settings) {
      setUsers(access.settings.users);
    }
  }, [access.settings]);

  const [newUserId, setNewUserId] = useState('');
  const [usersBusy, setUsersBusy] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);

  const [isPublic, setIsPublic] = useState(false);
  useEffect(() => {
    setIsPublic(access.settings?.public ?? false);
  }, [access.settings?.public]);

  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  if (access.loading && !access.settings) {
    return <Spinner label="Проверяем права…" />;
  }

  if (!access.canManage) {
    return <Notice variant="warn">Настройки портала доступны владельцу и доверенным пользователям.</Notice>;
  }

  const saveInfo = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    await form.submit(async () => {
      const headers: Record<string, string> = {};
      if (infoEtag) {
        headers['If-Match'] = infoEtag;
      }
      const { data, etag } = await apiSend<PortalInfoResponse>(
        'PATCH',
        `/portals/${portalId}`,
        { name: name.trim(), description: description.trim() },
        headers,
      );
      updateInfoEtag(etag);
      reloadInfo();
      notify(`Портал «${data.namePortal}» сохранён`, 'ok');
      setSaved(true);
    });
  };

  const replaceUsers = async (userIds: number[]) => {
    setUsersBusy(true);
    setUsersError(null);
    try {
      const { data } = await apiSend<PortalSettingsResponse>('PUT', `/portals/${portalId}/settings/users`, {
        userIds,
      });
      setUsers(data.users);
      access.reload();
      notify('Состав участников обновлён', 'ok');
    } catch (cause) {
      setUsersError(errorMessage(cause));
    } finally {
      setUsersBusy(false);
    }
  };

  const addUser = () => {
    const id = Number(newUserId);
    if (!Number.isSafeInteger(id) || id <= 0) {
      setUsersError('Укажите положительный числовой ID пользователя');
      return;
    }
    if (users.some((user) => user.id === id)) {
      setUsersError('Пользователь уже является участником портала');
      return;
    }
    setNewUserId('');
    void replaceUsers([...users.map((user) => user.id), id]);
  };

  const removeUser = (id: number) => {
    if (!window.confirm('Удалить пользователя из участников портала?')) {
      return;
    }
    void replaceUsers(users.filter((user) => user.id !== id).map((user) => user.id));
  };

  const changeVisibility = async (next: boolean) => {
    setVisibilityBusy(true);
    setVisibilityError(null);
    try {
      await apiSend<void>('PUT', `/portals/${portalId}/settings/visibility`, { isPublic: next });
      setIsPublic(next);
      access.reload();
      notify(next ? 'Портал стал публичным' : 'Портал стал приватным', 'ok');
    } catch (cause) {
      setVisibilityError(errorMessage(cause));
    } finally {
      setVisibilityBusy(false);
    }
  };

  const deletePortal = async () => {
    if (!window.confirm('Удалить портал? Он будет скрыт вместе с заявками и статьями базы знаний.')) {
      return;
    }
    setDeleteBusy(true);
    setVisibilityError(null);
    try {
      const { data } = await apiSend<DeleteResult>('POST', '/portals/bulk-delete', { ids: [portalId] });
      if (data.count > 0) {
        notify('Портал удалён', 'ok');
        navigate('/');
      } else {
        setVisibilityError('Портал не удалён: удалять его может только владелец');
      }
    } catch (cause) {
      setVisibilityError(errorMessage(cause));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="stack">
      <form className="card form-card" onSubmit={saveInfo}>
        <h2>Основные сведения</h2>
        {form.error ? <ErrorBanner message={form.error} /> : null}
        {saved ? <div className="ok-banner">Изменения сохранены</div> : null}
        <label className="field">
          <span>Название</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={255}
            required
          />
        </label>
        <label className="field">
          <span>Описание</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={2500}
            rows={3}
          />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={form.submitting || !name.trim()}>
            {form.submitting ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </form>

      <div className="card form-card">
        <h2>Участники портала</h2>
        <p className="muted small">
          Доверенные пользователи могут управлять порталом, его заявками, базой знаний и ИИ-ассистентом.
        </p>
        {usersError ? <ErrorBanner message={usersError} /> : null}
        {users.length === 0 ? (
          <p className="muted">Участники не назначены.</p>
        ) : (
          <div className="list">
            {users.map((user) => (
              <div key={user.id} className="list-row">
                <div className="list-row-main">
                  <div className="list-row-title">{userDisplayName(user)}</div>
                  <div className="list-row-meta muted small">
                    {user.email} · ID {user.id}
                  </div>
                </div>
                {access.isOwner ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={usersBusy}
                    onClick={() => removeUser(user.id)}
                  >
                    Удалить
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}

        {access.isOwner ? (
          <div className="inline-actions">
            <label className="field field-inline">
              <span>ID пользователя</span>
              <input
                inputMode="numeric"
                value={newUserId}
                onChange={(event) => setNewUserId(event.target.value)}
                placeholder="Например, 3"
              />
            </label>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={usersBusy || !newUserId.trim()}
              onClick={addUser}
            >
              Добавить участника
            </button>
          </div>
        ) : (
          <Notice>Управлять участниками может только владелец портала.</Notice>
        )}
      </div>

      <div className="card form-card">
        <h2>Публичность</h2>
        {visibilityError ? <ErrorBanner message={visibilityError} /> : null}
        <Toggle
          checked={isPublic}
          onChange={(next) => void changeVisibility(next)}
          disabled={!access.isOwner || visibilityBusy}
          label="Публичный портал"
          hint="Публичный портал виден всем вошедшим пользователям, но управлять им они не могут."
        />
        {!access.isOwner ? <Notice>Публичность меняет только владелец портала.</Notice> : null}
      </div>

      {access.isOwner ? (
        <div className="card form-card danger-zone">
          <h2>Удаление портала</h2>
          <p className="muted small">
            Портал скрывается безвозвратно вместе с заявками и статьями базы знаний портала.
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-danger" disabled={deleteBusy} onClick={() => void deletePortal()}>
              {deleteBusy ? 'Удаление…' : 'Удалить портал'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
