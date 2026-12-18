import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';

import { ApiError, apiGet, apiSend, errorMessage } from '../../api/client';
import type {
  AiAnalysisResponse,
  AiAssistantResponse,
  AiChatMessageResponse,
  AiReplyDraftResponse,
  PageResponse,
} from '../../api/types';
import { EmptyState, ErrorBanner, Notice, SectionTitle, Spinner } from '../../components/ui';
import { useApiPage } from '../../hooks/useApiPage';
import { formatDate } from '../../lib/format';
import { useToast } from '../../toast/ToastContext';
import { DraftCard } from './DraftCard';

interface AiTicketPanelProps {
  portalId: number;
  ticketId: number;
  onMessageSent: () => void;
}

export function AiTicketPanel({ portalId, ticketId, onMessageSent }: AiTicketPanelProps) {
  const { notify } = useToast();
  const base = `/portals/${portalId}/ai-assistant`;

  const [analyzing, setAnalyzing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const settings = useApiPage<AiAssistantResponse | null>(
    async () => {
      try {
        const { data } = await apiGet<AiAssistantResponse>(base);
        return data;
      } catch (cause) {
        if (cause instanceof ApiError && (cause.status === 403 || cause.status === 404)) {
          return null;
        }
        throw cause;
      }
    },
    [base],
  );

  const analyses = useApiPage<PageResponse<AiAnalysisResponse>>(
    () =>
      apiGet<PageResponse<AiAnalysisResponse>>(
        `${base}/analyses?ticketId=${ticketId}&page=0&size=5&sortBy=createdAt&order=desc`,
      ).then(({ data }) => data),
    [base, ticketId],
  );

  const drafts = useApiPage<PageResponse<AiReplyDraftResponse>>(
    () =>
      apiGet<PageResponse<AiReplyDraftResponse>>(
        `${base}/reply-drafts?ticketId=${ticketId}&page=0&size=20&sortBy=createdAt&order=desc`,
      ).then(({ data }) => data),
    [base, ticketId],
  );

  const chat = useApiPage<AiChatMessageResponse[]>(
    () => apiGet<AiChatMessageResponse[]>(`${base}/tickets/${ticketId}/chat`).then(({ data }) => data),
    [base, ticketId],
  );

  const enabled = settings.data?.enabled ?? false;

  const runAnalysis = async () => {
    setAnalyzing(true);
    setActionError(null);
    try {
      await apiSend<AiAnalysisResponse>('POST', `${base}/analyze/tickets/${ticketId}`);
      notify('Анализ заявки готов', 'ok');
      analyses.reload();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setAnalyzing(false);
    }
  };

  const generateDraft = async () => {
    setGenerating(true);
    setActionError(null);
    try {
      const { data } = await apiSend<AiReplyDraftResponse>('POST', `${base}/tickets/${ticketId}/reply-drafts`);
      if (data.status === 'SENT') {
        notify('ИИ-ассистент опубликовал ответ в заявке', 'ok');
        onMessageSent();
      } else {
        notify('Черновик ответа готов', 'ok');
      }
      drafts.reload();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setGenerating(false);
    }
  };

  const sendChat = async (event: FormEvent) => {
    event.preventDefault();
    if (!chatInput.trim()) {
      return;
    }
    setChatSending(true);
    setChatError(null);
    try {
      await apiSend('POST', `${base}/tickets/${ticketId}/chat`, { message: chatInput.trim() });
      setChatInput('');
      chat.reload();
    } catch (cause) {
      setChatError(errorMessage(cause));
    } finally {
      setChatSending(false);
    }
  };

  if (settings.loading) {
    return <Spinner label="Проверяем ИИ-ассистента…" />;
  }

  if (settings.error) {
    return <ErrorBanner message={settings.error} onRetry={settings.reload} />;
  }

  if (!settings.data) {
    return (
      <Notice>
        ИИ-ассистент портала не настроен. <Link to={`/portals/${portalId}/ai`}>Настроить</Link>
      </Notice>
    );
  }

  if (!enabled) {
    return (
      <Notice variant="warn">
        ИИ-ассистент выключен. <Link to={`/portals/${portalId}/ai`}>Открыть настройки</Link>
      </Notice>
    );
  }

  return (
    <section className="section ai-panel">
      <SectionTitle
        title={`ИИ-ассистент${settings.data.displayName ? ` · ${settings.data.displayName}` : ''}`}
        actions={
          <div className="inline-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={analyzing}
              onClick={() => void runAnalysis()}
            >
              {analyzing ? 'Анализ…' : 'Проанализировать'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={generating}
              onClick={() => void generateDraft()}
            >
              {generating ? 'Генерация…' : 'Черновик ответа'}
            </button>
          </div>
        }
      />

      {actionError ? <ErrorBanner message={actionError} /> : null}

      {drafts.loading ? (
        <Spinner label="Загружаем черновики…" />
      ) : drafts.data && drafts.data.content.length > 0 ? (
        <div className="list-stack">
          {drafts.data.content.map((draft) => (
            <DraftCard
              key={draft.id}
              draft={draft}
              base={base}
              onChanged={() => drafts.reload()}
              onSent={() => {
                drafts.reload();
                onMessageSent();
              }}
            />
          ))}
        </div>
      ) : null}

      <div className="ai-grid">
        <div className="card ai-card">
          <h3>Анализы заявки</h3>
          {analyses.error ? <ErrorBanner message={analyses.error} onRetry={analyses.reload} /> : null}
          {analyses.loading ? (
            <Spinner label="Загружаем анализы…" />
          ) : analyses.data && analyses.data.content.length > 0 ? (
            <div className="list-stack">
              {analyses.data.content.map((analysis) => (
                <details key={analysis.id} className="ai-analysis">
                  <summary>
                    Анализ #{analysis.id} · {formatDate(analysis.createdAt)}
                  </summary>
                  <p className="ai-analysis-text">{analysis.analysisText}</p>
                </details>
              ))}
            </div>
          ) : (
            <EmptyState title="Анализов нет" hint="Запустите анализ, чтобы ИИ оценил заявку." />
          )}
        </div>

        <div className="card ai-card">
          <h3>Чат с ИИ по заявке</h3>
          {chat.error ? <ErrorBanner message={chat.error} onRetry={chat.reload} /> : null}
          {chat.loading ? (
            <Spinner label="Загружаем чат…" />
          ) : chat.data && chat.data.length > 0 ? (
            <div className="ai-chat">
              {chat.data.map((message) => (
                <div
                  key={message.id}
                  className={message.role === 'USER' ? 'ai-chat-msg ai-chat-user' : 'ai-chat-msg ai-chat-assistant'}
                >
                  <span className="muted small">
                    {message.role === 'USER' ? 'Вы' : 'ИИ'} · {formatDate(message.createdAt)}
                  </span>
                  <p>{message.content}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted small">Спросите ИИ о заявке: он видит её текст, сообщения и базу знаний портала.</p>
          )}
          {chatError ? <ErrorBanner message={chatError} /> : null}
          {settings.data.allowChat ? (
            <form className="form-stack" onSubmit={sendChat}>
              <label className="field">
                <span>Сообщение ИИ</span>
                <textarea
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  rows={2}
                  maxLength={20000}
                  placeholder="Например, предложи вариант ответа клиенту"
                />
              </label>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary btn-sm" disabled={chatSending || !chatInput.trim()}>
                  {chatSending ? 'Отправка…' : 'Спросить ИИ'}
                </button>
              </div>
            </form>
          ) : (
            <Notice variant="warn">Чат с ИИ отключён в настройках ассистента.</Notice>
          )}
        </div>
      </div>
    </section>
  );
}
