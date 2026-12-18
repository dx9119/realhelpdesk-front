import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { apiGet, apiSend } from '../api/client';
import type { UserInfoResponse, UserPlatformSource } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { ErrorBanner, PageHeader, Spinner } from '../components/ui';
import { useFormSubmit } from '../hooks/useFormSubmit';
import { useResource } from '../hooks/useResource';
import { formatDate, roleLabels, userStatusLabels } from '../lib/format';
import { useToast } from '../toast/ToastContext';

const platformLabels: Record<UserPlatformSource, string> = {
  LOCAL: 'Локальная учётная запись',
  TELEGRAM: 'Telegram',
  KEYCLOAK: 'Keycloak',
};

export function ProfilePage() {
  const { refreshProfile } = useAuth();
  const { notify } = useToast();
  const profile = useResource<UserInfoResponse>(() => apiGet<UserInfoResponse>('/users/profile'), []);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const form = useFormSubmit();
  const [formApplied, setFormApplied] = useState(false);

  const apply = (data: UserInfoResponse) => {
    setFirstName(data.firstName ?? '');
    setLastName(data.lastName ?? '');
    setMiddleName(data.middleName ?? '');
    setAdditionalInfo(data.additionalInfo ?? '');
    setFormApplied(true);
  };

  // Первичная инициализация формы из загруженного профиля.
  if (profile.data && !formApplied) {
    apply(profile.data);
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await form.submit(async () => {
      const headers: Record<string, string> = {};
      if (profile.etag) {
        headers['If-Match'] = profile.etag;
      }
      const { data, etag } = await apiSend<UserInfoResponse>(
        'PATCH',
        '/users/profile',
        {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          middleName: middleName.trim() || undefined,
          additionalInfo: additionalInfo.trim() || undefined,
        },
        headers,
      );
      apply(data);
      profile.updateEtag(etag);
      await refreshProfile();
      notify('Профиль сохранён', 'ok');
    });
  };

  if (profile.loading) {
    return (
      <div className="page">
        <Spinner label="Загружаем профиль…" />
      </div>
    );
  }

  if (profile.error || !profile.data) {
    return (
      <div className="page">
        <ErrorBanner message={profile.error ?? 'Профиль недоступен'} onRetry={profile.reload} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title="Профиль"
        subtitle="Данные учётной записи и настройки видимости для других пользователей."
        actions={
          <Link to="/notify-settings" className="btn btn-ghost">
            Email и уведомления
          </Link>
        }
      />

      <div className="card profile-summary">
        <div className="profile-row">
          <span className="muted">Email</span>
          <span>
            {profile.data.email}{' '}
            <span className={`badge ${profile.data.emailVerified ? 'badge-ok' : 'badge-warn'}`}>
              {profile.data.emailVerified ? 'подтверждён' : 'не подтверждён'}
            </span>
            {!profile.data.emailVerified ? (
              <>
                {' '}
                <Link to="/notify-settings">Подтвердить</Link>
              </>
            ) : null}
          </span>
        </div>
        <div className="profile-row">
          <span className="muted">Роль</span>
          <span>{roleLabels[profile.data.userRole] ?? profile.data.userRole}</span>
        </div>
        <div className="profile-row">
          <span className="muted">Статус</span>
          <span>{userStatusLabels[profile.data.userStatus] ?? profile.data.userStatus}</span>
        </div>
        <div className="profile-row">
          <span className="muted">Источник</span>
          <span>{platformLabels[profile.data.userPlatformSource] ?? profile.data.userPlatformSource}</span>
        </div>
        <div className="profile-row">
          <span className="muted">Создан</span>
          <span>{formatDate(profile.data.createdAt)}</span>
        </div>
      </div>

      <form className="card form-card" onSubmit={submit}>
        <h2>Личные данные</h2>
        {form.error ? <ErrorBanner message={form.error} /> : null}
        <div className="form-row">
          <label className="field">
            <span>Имя</span>
            <input value={firstName} onChange={(event) => setFirstName(event.target.value)} minLength={2} maxLength={20} required />
          </label>
          <label className="field">
            <span>Фамилия</span>
            <input value={lastName} onChange={(event) => setLastName(event.target.value)} minLength={2} maxLength={20} required />
          </label>
        </div>
        <label className="field">
          <span>Отчество</span>
          <input value={middleName} onChange={(event) => setMiddleName(event.target.value)} maxLength={20} />
        </label>
        <label className="field">
          <span>Дополнительная информация</span>
          <textarea
            value={additionalInfo}
            onChange={(event) => setAdditionalInfo(event.target.value)}
            rows={3}
            placeholder="Должность, контактные данные"
          />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={form.submitting}>
            {form.submitting ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </div>
  );
}
