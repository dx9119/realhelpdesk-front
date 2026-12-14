import { useCallback, useEffect, useState, type FormEvent } from 'react';

import { apiGet, apiSend, errorMessage } from '../api/client';
import type { UserInfoResponse } from '../api/types';
import { ErrorBanner, Spinner } from '../components/ui';
import { formatDate } from '../lib/format';

export function ProfilePage() {
  const [profile, setProfile] = useState<UserInfoResponse | null>(null);
  const [etag, setEtag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const apply = (data: UserInfoResponse, tag: string | null) => {
    setProfile(data);
    setEtag(tag);
    setFirstName(data.firstName ?? '');
    setLastName(data.lastName ?? '');
    setMiddleName(data.middleName ?? '');
    setAdditionalInfo(data.additionalInfo ?? '');
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, etag: tag } = await apiGet<UserInfoResponse>('/users/profile');
      apply(data, tag);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setFormError(null);
    try {
      const headers: Record<string, string> = {};
      if (etag) {
        headers['If-Match'] = etag;
      }
      const { data, etag: tag } = await apiSend<UserInfoResponse>(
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
      apply(data, tag);
      setSaved(true);
    } catch (cause) {
      setFormError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <Spinner label="Загружаем профиль…" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="page">
        <ErrorBanner message={error ?? 'Профиль недоступен'} onRetry={() => void load()} />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Профиль</h1>
          <p className="muted">Данные учётной записи и настройки видимости для других пользователей.</p>
        </div>
      </div>

      <div className="card profile-summary">
        <div className="profile-row">
          <span className="muted">Email</span>
          <span>
            {profile.email}{' '}
            <span className={`badge ${profile.emailVerified ? 'badge-ok' : 'badge-warn'}`}>
              {profile.emailVerified ? 'подтверждён' : 'не подтверждён'}
            </span>
          </span>
        </div>
        <div className="profile-row">
          <span className="muted">Роль</span>
          <span>{profile.userRole}</span>
        </div>
        <div className="profile-row">
          <span className="muted">Статус</span>
          <span>{profile.userStatus}</span>
        </div>
        <div className="profile-row">
          <span className="muted">Создан</span>
          <span>{formatDate(profile.createdAt)}</span>
        </div>
      </div>

      <form className="card form-card" onSubmit={submit}>
        <h2>Личные данные</h2>
        {formError ? <ErrorBanner message={formError} /> : null}
        {saved ? <div className="ok-banner">Изменения сохранены</div> : null}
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
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </div>
  );
}
