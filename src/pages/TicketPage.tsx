import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { apiDelete, apiDownload, apiGet, apiSend, apiUpload, errorMessage } from '../api/client';
import type {
  AttachmentResponse,
  ItemsResponse,
  MessageResponse,
  TicketPriority,
  TicketResponse,
  TicketStatus,
} from '../api/types';
import { Badge, EmptyState, ErrorBanner, PriorityBadge, Spinner, StatusBadge } from '../components/ui';
import { usePortalAccess } from '../hooks/usePortalAccess';
import { formatBytes, formatDate, initials, priorityLabels, statusLabels } from '../lib/format';
import { parseRouteId } from '../lib/routeId';
import { AiTicketPanel } from './ticket/AiTicketPanel';

const STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'CLOSED'];
const PRIORITIES: TicketPriority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE'];

export function TicketPage() {
  const params = useParams();
  const portalId = parseRouteId(params.portalId);
  const ticketId = parseRouteId(params.ticketId);
  const navigate = useNavigate();
  const base = portalId !== null && ticketId !== null ? `/portals/${portalId}/tickets/${ticketId}` : null;
  const access = usePortalAccess(portalId);

  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [attachments, setAttachments] = useState<AttachmentResponse[]>([]);

  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState('');

  const loadTicket = useCallback(async () => {
    if (!base) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiGet<TicketResponse>(base);
      setTicket(data);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [base]);

  const loadMessages = useCallback(async () => {
    if (!base) {
      return;
    }
    try {
      const { data } = await apiGet<ItemsResponse<MessageResponse>>(`${base}/messages`);
      setMessages(data.items);
    } catch {
      // лента сообщений не должна блокировать экран заявки
    }
  }, [base]);

  const loadAttachments = useCallback(async () => {
    if (!base) {
      return;
    }
    try {
      const { data } = await apiGet<ItemsResponse<AttachmentResponse>>(`${base}/attachments`);
      setAttachments(data.items);
    } catch {
      // вложения необязательны
    }
  }, [base]);

  useEffect(() => {
    void loadTicket();
    void loadMessages();
    void loadAttachments();
  }, [loadTicket, loadMessages, loadAttachments]);

  if (!base) {
    return (
      <div className="page">
        <Link to="/" className="back-link">
          ← Все порталы
        </Link>
        <ErrorBanner message="Некорректный адрес заявки" />
      </div>
    );
  }

  const changeStatus = async (status: TicketStatus) => {
    setActionError(null);
    try {
      await apiSend<void>('PUT', `${base}/status`, { status });
      await loadTicket();
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  };

  const changePriority = async (priority: TicketPriority) => {
    setActionError(null);
    try {
      await apiSend<void>('PUT', `${base}/priority`, { priority });
      await loadTicket();
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  };

  const removeTicket = async () => {
    if (!window.confirm('Удалить заявку? Действие скрывает её безвозвратно.')) {
      return;
    }
    setActionError(null);
    try {
      await apiDelete(base);
      navigate(`/portals/${portalId}`);
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  };

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!messageText.trim()) {
      return;
    }
    setSending(true);
    setActionError(null);
    try {
      await apiSend<{ id: number }>('POST', `${base}/messages`, { messageText: messageText.trim() });
      setMessageText('');
      await loadMessages();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setSending(false);
    }
  };

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setUploading(true);
    setActionError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (uploadNote.trim()) {
        formData.append('messageText', uploadNote.trim());
      }
      await apiUpload<AttachmentResponse>(`${base}/attachments`, formData);
      setUploadNote('');
      event.target.value = '';
      await Promise.all([loadAttachments(), loadMessages()]);
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setUploading(false);
    }
  };

  const download = async (attachment: AttachmentResponse) => {
    setActionError(null);
    try {
      const blob = await apiDownload(`${base}/attachments/${attachment.id}`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.fileName;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  };

  if (loading) {
    return (
      <div className="page">
        <Spinner label="Загружаем заявку…" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="page">
        <Link to={`/portals/${portalId}`} className="back-link">
          ← К порталу
        </Link>
        <ErrorBanner message={error ?? 'Заявка не найдена'} onRetry={() => void loadTicket()} />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="back-links">
        <Link to={`/portals/${portalId}`} className="back-link">
          ← {ticket.portalName}
        </Link>
        <Link to="/tickets" className="back-link">
          Все заявки
        </Link>
      </div>

      <div className="card ticket-head">
        <div className="ticket-head-top">
          <div>
            <span className="mono muted">#{ticket.id}</span>
            <h1>{ticket.title}</h1>
            <p className="muted small">
              Автор: {ticket.authorFullName} · создана {formatDate(ticket.createdAt)}
            </p>
          </div>
          <div className="badge-group">
            <PriorityBadge priority={ticket.ticketPriority} />
            <StatusBadge status={ticket.ticketStatus} />
          </div>
        </div>

        {ticket.body ? <p className="ticket-body">{ticket.body}</p> : null}

        <div className="ticket-actions">
          <label className="field field-inline">
            <span>Статус</span>
            <select value={ticket.ticketStatus} onChange={(event) => void changeStatus(event.target.value as TicketStatus)}>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {statusLabels[value]}
                </option>
              ))}
            </select>
          </label>
          <label className="field field-inline">
            <span>Приоритет</span>
            <select
              value={ticket.ticketPriority}
              onChange={(event) => void changePriority(event.target.value as TicketPriority)}
            >
              {PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {priorityLabels[value]}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-danger btn-sm" onClick={() => void removeTicket()}>
            Удалить заявку
          </button>
        </div>
      </div>

      {actionError ? <ErrorBanner message={actionError} /> : null}

      <section className="section">
        <h2>Сообщения</h2>
        {messages.length === 0 ? (
          <EmptyState title="Сообщений пока нет" hint="Напишите первое сообщение по заявке." />
        ) : (
          <div className="messages">
            {messages.map((message) => {
              const isAi = message.senderType === 'AI' || message.aiGenerated === true;
              const author = isAi ? message.aiAssistantName || message.authorFullName : message.authorFullName;
              return (
                <article key={message.id} className={isAi ? 'message message-ai' : 'message'}>
                  <span className={isAi ? 'avatar avatar-sm avatar-ai' : 'avatar avatar-sm'}>
                    {isAi ? 'ИИ' : initials(message.authorFullName)}
                  </span>
                  <div className="message-body">
                    <div className="message-meta">
                      <strong>{author}</strong>
                      {isAi ? <Badge tone="ai">ИИ-ассистент</Badge> : null}
                      <span className="muted small">{formatDate(message.createdAt)}</span>
                    </div>
                    <p>{message.messageText}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <form className="card form-card" onSubmit={sendMessage}>
          <label className="field">
            <span>Новое сообщение</span>
            <textarea
              value={messageText}
              onChange={(event) => setMessageText(event.target.value)}
              maxLength={8000}
              rows={3}
              placeholder="Ответьте по заявке…"
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={sending || !messageText.trim()}>
              {sending ? 'Отправка…' : 'Отправить'}
            </button>
          </div>
        </form>
      </section>

      {access.canManage && portalId !== null && ticketId !== null ? (
        <AiTicketPanel portalId={portalId} ticketId={ticketId} onMessageSent={() => void loadMessages()} />
      ) : null}

      <section className="section">
        <h2>Вложения</h2>
        {attachments.length === 0 ? (
          <EmptyState title="Файлов нет" hint="Прикрепите файл к заявке ниже." />
        ) : (
          <div className="list card">
            {attachments.map((attachment) => (
              <div key={attachment.id} className="list-row">
                <div className="list-row-main">
                  <div className="list-row-title">{attachment.fileName}</div>
                  <div className="list-row-meta muted small">
                    {formatBytes(attachment.sizeBytes)} · {attachment.uploadedByFullName} ·{' '}
                    {formatDate(attachment.createdAt)}
                  </div>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => void download(attachment)}>
                  Скачать
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="card form-card">
          <label className="field">
            <span>Комментарий к файлу (необязательно)</span>
            <input value={uploadNote} onChange={(event) => setUploadNote(event.target.value)} placeholder="Например, скриншот ошибки" />
          </label>
          <label className="field">
            <span>Файл</span>
            <input type="file" onChange={(event) => void upload(event)} disabled={uploading} />
          </label>
          {uploading ? <span className="muted small">Загрузка…</span> : null}
        </div>
      </section>
    </div>
  );
}
