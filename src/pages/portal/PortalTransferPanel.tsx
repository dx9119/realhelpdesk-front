import { useState, type FormEvent } from 'react';

import { ApiError, apiGet, apiSend, errorMessage } from '../../api/client';
import type { PortalTransferResponse } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { ErrorBanner, Notice, Spinner } from '../../components/ui';
import { useApiPage } from '../../hooks/useApiPage';
import { useFormSubmit } from '../../hooks/useFormSubmit';
import { formatDate } from '../../lib/format';
import { useToast } from '../../toast/ToastContext';

interface PortalTransferPanelProps {
  portalId: number;
  isOwner: boolean;
  /** accepted=true — передача подтверждена, false — отклонена/отозвана. */
  onResolved?: (accepted: boolean) => void;
}

export function PortalTransferPanel({ portalId, isOwner, onResolved }: PortalTransferPanelProps) {
  const { profile, email } = useAuth();
  const { notify } = useToast();
  const currentEmail = (profile?.email || email || '').toLowerCase();

  const pending = useApiPage<PortalTransferResponse | null>(async () => {
    try {
      const { data } = await apiGet<PortalTransferResponse>(`/portals/${portalId}/owner-transfer`);
      return data;
    } catch (cause) {
      if (cause instanceof ApiError && (cause.status === 404 || cause.status === 403)) {
        return null;
      }
      throw cause;
    }
  }, [portalId]);

  const [emailValue, setEmailValue] = useState('');
  const [reason, setReason] = useState('');
  const [keepOldOwner, setKeepOldOwner] = useState(true);
  const [decisionReason, setDecisionReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const form = useFormSubmit();

  const transfer = pending.data ?? null;
  const isProposed =
    transfer !== null && currentEmail !== '' && transfer.proposedOwnerEmail.toLowerCase() === currentEmail;

  const initiate = async (event: FormEvent) => {
    event.preventDefault();
    setActionError(null);
    await form.submit(async () => {
      await apiSend<PortalTransferResponse>('POST', `/portals/${portalId}/owner-transfer`, {
        email: emailValue.trim(),
        reason: reason.trim(),
        keepOldOwnerAsMember: keepOldOwner,
      });
      setEmailValue('');
      setReason('');
      notify('Запрос на передачу владения создан', 'ok');
      pending.reload();
    });
  };

  const cancel = async () => {
    if (!window.confirm('Отозвать запрос на передачу владения?')) {
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await apiSend<PortalTransferResponse>('POST', `/portals/${portalId}/owner-transfer/cancel`);
      notify('Запрос на передачу отозван', 'ok');
      pending.reload();
      onResolved?.(false);
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const decide = async (action: 'confirm' | 'reject') => {
    if (!decisionReason.trim()) {
      setActionError('Укажите причину решения');
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await apiSend<PortalTransferResponse>('POST', `/portals/${portalId}/owner-transfer/${action}`, {
        reason: decisionReason.trim(),
      });
      notify(action === 'confirm' ? 'Передача владения подтверждена' : 'Передача владения отклонена', 'ok');
      setDecisionReason('');
      pending.reload();
      onResolved?.(action === 'confirm');
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  if (pending.loading) {
    return <Spinner label="Проверяем статус передачи…" />;
  }

  if (pending.error) {
    return <ErrorBanner message={pending.error} onRetry={pending.reload} />;
  }

  return (
    <div className="stack">
      {actionError ? <ErrorBanner message={actionError} /> : null}

      {transfer ? (
        <div className="card form-card">
          <h2>Активный запрос на передачу</h2>
          <div className="detail-grid">
            <div>
              <span className="muted small">Портал</span>
              <span>{transfer.portalName}</span>
            </div>
            <div>
              <span className="muted small">Инициатор</span>
              <span>{transfer.initiatorName}</span>
            </div>
            <div>
              <span className="muted small">Новый владелец</span>
              <span>{transfer.proposedOwnerEmail}</span>
            </div>
            <div>
              <span className="muted small">Действует до</span>
              <span>{formatDate(transfer.expiresAt)}</span>
            </div>
            <div>
              <span className="muted small">Прежний владелец остаётся участником</span>
              <span>{transfer.keepOldOwnerAsMember ? 'Да' : 'Нет'}</span>
            </div>
            <div>
              <span className="muted small">Причина передачи</span>
              <span>{transfer.reasonInitiator}</span>
            </div>
          </div>

          {isProposed ? (
            <>
              <label className="field">
                <span>Причина решения</span>
                <textarea
                  value={decisionReason}
                  onChange={(event) => setDecisionReason(event.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="Кратко поясните решение"
                />
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => void decide('confirm')}
                >
                  Подтвердить передачу
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={busy}
                  onClick={() => void decide('reject')}
                >
                  Отклонить
                </button>
              </div>
            </>
          ) : isOwner ? (
            <div className="form-actions">
              <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void cancel()}>
                Отозвать запрос
              </button>
            </div>
          ) : (
            <Notice variant="warn">Решение по передаче принимает только предлагаемый новый владелец.</Notice>
          )}
        </div>
      ) : isOwner ? (
        <form className="card form-card" onSubmit={initiate}>
          <h2>Передать владение порталом</h2>
          <p className="muted small">
            Запрос действует 72 часа. Одновременно на портал может быть только один активный запрос.
          </p>
          {form.error ? <ErrorBanner message={form.error} /> : null}
          <label className="field">
            <span>Email нового владельца</span>
            <input
              type="email"
              value={emailValue}
              onChange={(event) => setEmailValue(event.target.value)}
              required
              maxLength={255}
              placeholder="owner@example.com"
            />
          </label>
          <label className="field">
            <span>Причина передачи</span>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              required
              rows={3}
              maxLength={2000}
              placeholder="Например, смена ответственного сотрудника"
            />
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={keepOldOwner}
              onChange={(event) => setKeepOldOwner(event.target.checked)}
            />
            <span>Оставить прежнего владельца участником портала</span>
          </label>
          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={form.submitting || !emailValue.trim() || !reason.trim()}
            >
              {form.submitting ? 'Отправка…' : 'Отправить запрос'}
            </button>
          </div>
        </form>
      ) : (
        <Notice>Активного запроса на передачу владения нет.</Notice>
      )}
    </div>
  );
}
