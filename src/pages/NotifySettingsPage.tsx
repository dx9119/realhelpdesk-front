import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { apiGet, apiSend, errorMessage } from '../api/client';
import type { EmailInfoResponse, NotificationEvent } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Badge, ErrorBanner, Notice, PageHeader, SectionTitle, Spinner } from '../components/ui';
import { useApiPage } from '../hooks/useApiPage';
import { getCaptchaToken } from '../lib/captcha';
import { notificationLabels } from '../lib/format';
import { useToast } from '../toast/ToastContext';

const EMAIL_EVENTS: NotificationEvent[] = [
  'NEW_TICKET_OR_MESSAGE',
  'NEW_TICKET',
  'NEW_MESSAGE',
  'NEW_SYSTEM_MESSAGE',
  'NEW_PORTAL',
  'CHANGE_TICKET',
  'TICKET_DELETED',
  'PORTAL_DELETED',
  'PORTAL_TRANSFER_REQUESTED',
  'PORTAL_TRANSFER_ACCEPTED',
  'PORTAL_TRANSFER_REJECTED',
  'PORTAL_TRANSFER_CANCELLED',
  'PORTAL_TRANSFER_EXPIRED',
  'AI_ANALYSIS_READY',
  'AI_REPLY_SUGGESTED',
  'AI_CONDITION_TRIGGERED',
  'AI_AUTO_REPLY_SENT',
  'AI_ERROR',
  'AI_LIMIT_REACHED',
  'AI_KEY_CLEARED',
];

export function NotifySettingsPage() {
  const { profile, refreshProfile } = useAuth();
  const { notify } = useToast();

  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const [eventToMute, setEventToMute] = useState<NotificationEvent>('NEW_TICKET_OR_MESSAGE');
  const [muting, setMuting] = useState(false);
  const [muteError, setMuteError] = useState<string | null>(null);

  const emailInfo = useApiPage<EmailInfoResponse>(
    () => apiGet<EmailInfoResponse>('/email/info').then(({ data }) => data),
    [],
  );

  const sendCode = async () => {
    setSendingCode(true);
    setCodeError(null);
    try {
      const token = await getCaptchaToken('email-code');
      await apiSend<void>('POST', '/email/codes', undefined, { 'X-Captcha-Token': token });
      setCodeSent(true);
      notify('Код подтверждения отправлен на ваш email', 'ok');
    } catch (cause) {
      setCodeError(errorMessage(cause));
    } finally {
      setSendingCode(false);
    }
  };

  const confirm = async (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d+$/.test(code.trim())) {
      setConfirmError('Код подтверждения состоит только из цифр');
      return;
    }
    setConfirming(true);
    setConfirmError(null);
    try {
      await apiSend<void>('POST', `/email/confirmations/${code.trim()}`);
      notify('Email подтверждён', 'ok');
      setCode('');
      setCodeSent(false);
      await refreshProfile();
    } catch (cause) {
      setConfirmError(errorMessage(cause));
    } finally {
      setConfirming(false);
    }
  };

  const muteEvent = async () => {
    setMuting(true);
    setMuteError(null);
    try {
      await apiSend<void>('DELETE', `/email/notifications/${eventToMute}`);
      notify('Email-оповещения по событию отключены', 'ok');
      emailInfo.reload();
    } catch (cause) {
      setMuteError(errorMessage(cause));
    } finally {
      setMuting(false);
    }
  };

  const unmuteAll = async () => {
    setMuting(true);
    setMuteError(null);
    try {
      await apiSend<void>('DELETE', '/email/notifications/NONE');
      notify('Все email-оповещения снова включены', 'ok');
      emailInfo.reload();
    } catch (cause) {
      setMuteError(errorMessage(cause));
    } finally {
      setMuting(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="Email и уведомления"
        subtitle="Подтверждение адреса и управление email-рассылкой."
        actions={
          <Link to="/notifications" className="btn btn-ghost">
            К уведомлениям
          </Link>
        }
      />

      <section className="section">
        <SectionTitle
          title="Подтверждение email"
          actions={
            profile ? (
              <Badge tone={profile.emailVerified ? 'ok' : 'warn'}>
                {profile.emailVerified ? 'Подтверждён' : 'Не подтверждён'}
              </Badge>
            ) : null
          }
        />

        {profile ? (
          <p className="muted">
            Текущий адрес: <strong>{profile.email}</strong>
          </p>
        ) : (
          <Spinner label="Загружаем профиль…" />
        )}

        {profile && !profile.emailVerified ? (
          <div className="card form-card">
            <Notice variant="warn">
              Для создания порталов и получения писем подтвердите email: запросите код и введите его ниже.
            </Notice>
            {codeError ? <ErrorBanner message={codeError} /> : null}
            <div className="form-actions form-actions-start">
              <button
                type="button"
                className="btn btn-primary"
                disabled={sendingCode}
                onClick={() => void sendCode()}
              >
                {sendingCode ? 'Отправка…' : codeSent ? 'Отправить код ещё раз' : 'Отправить код на email'}
              </button>
            </div>

            {codeSent ? (
              <form className="form-stack" onSubmit={confirm}>
                {confirmError ? <ErrorBanner message={confirmError} /> : null}
                <label className="field">
                  <span>Код из письма</span>
                  <input
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Например, 123456"
                    required
                  />
                </label>
                <div className="form-actions form-actions-start">
                  <button type="submit" className="btn btn-primary" disabled={confirming || !code.trim()}>
                    {confirming ? 'Проверка…' : 'Подтвердить email'}
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className="section">
        <SectionTitle title="Email-оповещения" />

        {emailInfo.loading ? (
          <Spinner label="Загружаем email-политику…" />
        ) : emailInfo.error ? (
          <ErrorBanner message={emailInfo.error} onRetry={emailInfo.reload} />
        ) : emailInfo.data ? (
          <div className="card form-card">
            {emailInfo.data.muteLevel === 'NONE' ? (
              <Notice variant="ok">Все email-оповещения включены.</Notice>
            ) : (
              <Notice variant="warn">
                Отключены письма: <strong>{notificationLabels[emailInfo.data.muteLevel] ?? emailInfo.data.muteLevel}</strong>
              </Notice>
            )}

            {muteError ? <ErrorBanner message={muteError} /> : null}

            <div className="form-row">
              <label className="field">
                <span>Отключить письма по событию</span>
                <select
                  value={eventToMute}
                  onChange={(event) => setEventToMute(event.target.value as NotificationEvent)}
                >
                  {EMAIL_EVENTS.map((event) => (
                    <option key={event} value={event}>
                      {notificationLabels[event] ?? event}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="inline-actions">
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={muting}
                onClick={() => void muteEvent()}
              >
                {muting ? 'Применение…' : 'Отключить это событие'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={muting || emailInfo.data.muteLevel === 'NONE'}
                onClick={() => void unmuteAll()}
              >
                Включить все письма
              </button>
            </div>
            <p className="muted small">
              Отписка действует для адреса {profile?.email ?? 'вашей учётной записи'}. Служебные письма
              (например, восстановление доступа) не отключаются.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
