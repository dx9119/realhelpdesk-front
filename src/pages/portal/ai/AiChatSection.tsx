import { useState, type FormEvent } from 'react';

import { apiGet, apiSend, errorMessage } from '../../../api/client';
import type { AiChatMessageResponse } from '../../../api/types';
import { EmptyState, ErrorBanner, SectionTitle, Spinner } from '../../../components/ui';
import { useApiPage } from '../../../hooks/useApiPage';
import { formatDate } from '../../../lib/format';

export function AiChatSection({ portalId }: { portalId: number }) {
  const base = `/portals/${portalId}/ai-assistant`;
  const chat = useApiPage<AiChatMessageResponse[]>(
    () => apiGet<AiChatMessageResponse[]>(`${base}/chat`).then(({ data }) => data),
    [base],
  );

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!input.trim()) {
      return;
    }
    setSending(true);
    setError(null);
    try {
      await apiSend('POST', `${base}/chat`, { message: input.trim() });
      setInput('');
      chat.reload();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="stack">
      <SectionTitle title="Чат с ИИ-ассистентом портала" />
      <p className="muted small">Общий чат портала: ассистент видит базу знаний и настройки портала.</p>

      {chat.error ? <ErrorBanner message={chat.error} onRetry={chat.reload} /> : null}

      {chat.loading ? (
        <Spinner label="Загружаем чат…" />
      ) : chat.data && chat.data.length > 0 ? (
        <div className="ai-chat card">
          {chat.data.map((message) => (
            <div
              key={message.id}
              className={message.role === 'USER' ? 'ai-chat-msg ai-chat-user' : 'ai-chat-msg ai-chat-assistant'}
            >
              <span className="muted small">
                {message.role === 'USER' ? 'Вы' : 'ИИ-ассистент'} · {formatDate(message.createdAt)}
              </span>
              <p>{message.content}</p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="История чата пуста" hint="Задайте первый вопрос ИИ-ассистенту портала." />
      )}

      {error ? <ErrorBanner message={error} /> : null}

      <form className="card form-card" onSubmit={send}>
        <label className="field">
          <span>Сообщение</span>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={3}
            maxLength={20000}
            placeholder="Например, подготовь шаблон ответа для типовой проблемы"
          />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
            {sending ? 'Отправка…' : 'Отправить'}
          </button>
        </div>
      </form>
    </div>
  );
}
