import { useEffect, useState } from 'react';

import { apiSend, errorMessage } from '../../api/client';
import type { AiReplyDraftResponse } from '../../api/types';
import { Badge, ErrorBanner } from '../../components/ui';
import { draftStatusLabels, formatDate } from '../../lib/format';
import { useToast } from '../../toast/ToastContext';

interface DraftCardProps {
  draft: AiReplyDraftResponse;
  /** Базовый путь ИИ-ассистента портала: /portals/{portalId}/ai-assistant. */
  base: string;
  onChanged: () => void;
  onSent: () => void;
}

export function DraftCard({ draft, base, onChanged, onSent }: DraftCardProps) {
  const { notify } = useToast();
  const initial = draft.editedText ?? draft.originalText;
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setText(draft.editedText ?? draft.originalText);
  }, [draft.id, draft.updatedAt, draft.editedText, draft.originalText]);

  const active = draft.status === 'DRAFT' || draft.status === 'EDITED';
  const dirty = text.trim() !== initial.trim();

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiSend<AiReplyDraftResponse>('PATCH', `${base}/reply-drafts/${draft.id}`, { text: text.trim() });
      notify('Черновик сохранён', 'ok');
      onChanged();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!window.confirm('Отправить черновик в заявку как сообщение ИИ-ассистента?')) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiSend<AiReplyDraftResponse>('POST', `${base}/reply-drafts/${draft.id}/send`);
      notify('Черновик отправлен в заявку', 'ok');
      onSent();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card ai-draft">
      <div className="meta-row">
        <Badge tone={active ? 'warn' : 'neutral'}>{draftStatusLabels[draft.status]}</Badge>
        <span className="muted small">
          черновик #{draft.id} · заявка #{draft.ticketId} · {formatDate(draft.createdAt)}
        </span>
      </div>
      {error ? <ErrorBanner message={error} /> : null}
      {active ? (
        <>
          <label className="field">
            <span>Текст ответа</span>
            <textarea value={text} onChange={(event) => setText(event.target.value)} rows={6} maxLength={20000} />
          </label>
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={busy || !dirty || !text.trim()}
              onClick={() => void save()}
            >
              Сохранить правки
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy || dirty || !text.trim()}
              onClick={() => void send()}
            >
              Отправить в заявку
            </button>
          </div>
          {dirty ? <span className="muted small">Сначала сохраните правки, затем отправьте черновик.</span> : null}
        </>
      ) : (
        <p className="ai-draft-text">{draft.editedText ?? draft.originalText}</p>
      )}
    </div>
  );
}
