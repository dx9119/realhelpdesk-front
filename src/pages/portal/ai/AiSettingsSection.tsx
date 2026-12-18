import { useEffect, useState, type FormEvent } from 'react';

import { apiGet, apiSend, errorMessage } from '../../../api/client';
import type {
  AiAssistantResponse,
  AiKnowledgeScope,
  AiReplyMode,
  AiTicketScope,
} from '../../../api/types';
import { Badge, ErrorBanner, Notice, SectionTitle, Spinner, Toggle } from '../../../components/ui';
import { useResource } from '../../../hooks/useResource';
import {
  aiKnowledgeScopeLabels,
  aiReplyModeLabels,
  aiTicketScopeLabels,
  formatDate,
} from '../../../lib/format';
import { useToast } from '../../../toast/ToastContext';

const REPLY_MODES: AiReplyMode[] = ['DRAFT_ONLY', 'AUTO_SEND'];
const KNOWLEDGE_SCOPES: AiKnowledgeScope[] = ['PORTAL_ONLY', 'PORTAL_AND_GLOBAL'];
const TICKET_SCOPES: AiTicketScope[] = ['ALL', 'NEW_ONLY', 'FROM_DATE'];

interface AiFormState {
  displayName: string;
  baseUrl: string;
  model: string;
  temperature: string;
  maxTokens: string;
  timeoutSeconds: string;
  apiKey: string;
  systemPrompt: string;
  analysisPrompt: string;
  replyPrompt: string;
  notificationPrompt: string;
  chatPrompt: string;
  replyMode: AiReplyMode;
  knowledgeScope: AiKnowledgeScope;
  ticketScope: AiTicketScope;
  ticketsFrom: string;
  analyzeAttachments: boolean;
  maskPii: boolean;
  allowStatusChange: boolean;
  allowPriorityChange: boolean;
  allowChat: boolean;
  autoAnalyzeOnCreate: boolean;
  autoAnalyzeOnMessage: boolean;
  maxArticles: string;
  maxKnowledgeChars: string;
  maxInputChars: string;
  maxAttachmentChars: string;
  maxAttachmentBytes: string;
  dailyRequests: string;
  dailyTokens: string;
  monthlyTokens: string;
  chatDailyRequests: string;
  batchDailyRequests: string;
  maxBatchSize: string;
  maxVariants: string;
}

function toLocalInput(iso: string | null): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toForm(data: AiAssistantResponse): AiFormState {
  return {
    displayName: data.displayName ?? '',
    baseUrl: data.baseUrl ?? '',
    model: data.model ?? '',
    temperature: String(data.temperature),
    maxTokens: String(data.maxTokens),
    timeoutSeconds: String(data.timeoutSeconds),
    apiKey: '',
    systemPrompt: data.systemPrompt ?? '',
    analysisPrompt: data.analysisPrompt ?? '',
    replyPrompt: data.replyPrompt ?? '',
    notificationPrompt: data.notificationPrompt ?? '',
    chatPrompt: data.chatPrompt ?? '',
    replyMode: data.replyMode,
    knowledgeScope: data.knowledgeScope,
    ticketScope: data.ticketScope,
    ticketsFrom: toLocalInput(data.ticketsFrom),
    analyzeAttachments: data.analyzeAttachments,
    maskPii: data.maskPii,
    allowStatusChange: data.allowStatusChange,
    allowPriorityChange: data.allowPriorityChange,
    allowChat: data.allowChat,
    autoAnalyzeOnCreate: data.autoAnalyzeOnCreate,
    autoAnalyzeOnMessage: data.autoAnalyzeOnMessage,
    maxArticles: String(data.maxArticles),
    maxKnowledgeChars: String(data.maxKnowledgeChars),
    maxInputChars: String(data.maxInputChars),
    maxAttachmentChars: String(data.maxAttachmentChars),
    maxAttachmentBytes: String(data.maxAttachmentBytes),
    dailyRequests: String(data.dailyRequests),
    dailyTokens: String(data.dailyTokens),
    monthlyTokens: String(data.monthlyTokens),
    chatDailyRequests: String(data.chatDailyRequests),
    batchDailyRequests: String(data.batchDailyRequests),
    maxBatchSize: String(data.maxBatchSize),
    maxVariants: String(data.maxVariants),
  };
}

function orNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function AiSettingsSection({ portalId }: { portalId: number }) {
  const { notify } = useToast();
  const base = `/portals/${portalId}/ai-assistant`;
  const settings = useResource<AiAssistantResponse>(() => apiGet<AiAssistantResponse>(base), [base]);

  const [form, setForm] = useState<AiFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  useEffect(() => {
    if (settings.data) {
      setForm(toForm(settings.data));
    }
  }, [settings.data]);

  const update = <K extends keyof AiFormState>(key: K, value: AiFormState[K]) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form) {
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const headers: Record<string, string> = {};
      if (settings.etag) {
        headers['If-Match'] = settings.etag;
      }
      const body = {
        displayName: form.displayName.trim(),
        baseUrl: orNull(form.baseUrl),
        model: orNull(form.model),
        temperature: Number(form.temperature),
        maxTokens: Number(form.maxTokens),
        timeoutSeconds: Number(form.timeoutSeconds),
        apiKey: orNull(form.apiKey),
        systemPrompt: orNull(form.systemPrompt),
        analysisPrompt: orNull(form.analysisPrompt),
        replyPrompt: orNull(form.replyPrompt),
        notificationPrompt: orNull(form.notificationPrompt),
        chatPrompt: orNull(form.chatPrompt),
        replyMode: form.replyMode,
        knowledgeScope: form.knowledgeScope,
        ticketScope: form.ticketScope,
        ticketsFrom:
          form.ticketScope === 'FROM_DATE' && form.ticketsFrom ? new Date(form.ticketsFrom).toISOString() : null,
        analyzeAttachments: form.analyzeAttachments,
        maskPii: form.maskPii,
        allowStatusChange: form.allowStatusChange,
        allowPriorityChange: form.allowPriorityChange,
        allowChat: form.allowChat,
        autoAnalyzeOnCreate: form.autoAnalyzeOnCreate,
        autoAnalyzeOnMessage: form.autoAnalyzeOnMessage,
        maxArticles: Number(form.maxArticles),
        maxKnowledgeChars: Number(form.maxKnowledgeChars),
        maxInputChars: Number(form.maxInputChars),
        maxAttachmentChars: Number(form.maxAttachmentChars),
        maxAttachmentBytes: Number(form.maxAttachmentBytes),
        dailyRequests: Number(form.dailyRequests),
        dailyTokens: Number(form.dailyTokens),
        monthlyTokens: Number(form.monthlyTokens),
        chatDailyRequests: Number(form.chatDailyRequests),
        batchDailyRequests: Number(form.batchDailyRequests),
        maxBatchSize: Number(form.maxBatchSize),
        maxVariants: Number(form.maxVariants),
      };
      const result = await apiSend<AiAssistantResponse>('PUT', base, body, headers);
      settings.updateEtag(result.etag);
      settings.reload();
      setForm((current) => (current ? { ...current, apiKey: '' } : current));
      notify('Настройки ИИ-ассистента сохранены', 'ok');
    } catch (cause) {
      setSaveError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const toggleEnabled = async () => {
    if (!settings.data) {
      return;
    }
    const action = settings.data.enabled ? 'disable' : 'enable';
    if (
      action === 'disable' &&
      !window.confirm('Выключить ИИ-ассистента? Автоматические ответы и анализ новых заявок остановятся.')
    ) {
      return;
    }
    setToggling(true);
    setToggleError(null);
    try {
      await apiSend<AiAssistantResponse>('POST', `${base}/${action}`);
      settings.reload();
      notify(action === 'enable' ? 'ИИ-ассистент включён' : 'ИИ-ассистент выключен', 'ok');
    } catch (cause) {
      setToggleError(errorMessage(cause));
    } finally {
      setToggling(false);
    }
  };

  if (settings.loading) {
    return <Spinner label="Загружаем настройки ИИ-ассистента…" />;
  }

  if (settings.error || !settings.data || !form) {
    return <ErrorBanner message={settings.error ?? 'Настройки недоступны'} onRetry={settings.reload} />;
  }

  const data = settings.data;

  return (
    <div className="stack">
      <SectionTitle
        title="Настройки ИИ-ассистента"
        actions={
          <div className="inline-actions">
            <Badge tone={data.enabled ? 'ok' : 'neutral'}>{data.enabled ? 'Включён' : 'Выключен'}</Badge>
            <button
              type="button"
              className={data.enabled ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm'}
              disabled={toggling}
              onClick={() => void toggleEnabled()}
            >
              {toggling ? 'Применение…' : data.enabled ? 'Выключить' : 'Включить'}
            </button>
          </div>
        }
      />

      {toggleError ? <ErrorBanner message={toggleError} /> : null}
      {data.enabledAt ? (
        <span className="muted small">Включён {formatDate(data.enabledAt)} · обновлён {formatDate(data.updatedAt)}</span>
      ) : null}

      {!data.enabled ? (
        <Notice>
          Для включения ассистента заполните обязательные поля: имя агента, baseUrl, модель, API-ключ и лимиты, затем
          сохраните настройки и нажмите «Включить».
        </Notice>
      ) : null}

      <form className="stack" onSubmit={submit}>
        {saveError ? <ErrorBanner message={saveError} /> : null}

        <div className="card form-card">
          <h2>Провайдер</h2>
          <div className="form-row">
            <label className="field">
              <span>Имя агента</span>
              <input
                value={form.displayName}
                onChange={(event) => update('displayName', event.target.value)}
                maxLength={255}
                required
                placeholder="Например, Ассистент поддержки"
              />
            </label>
            <label className="field">
              <span>Модель</span>
              <input
                value={form.model}
                onChange={(event) => update('model', event.target.value)}
                maxLength={255}
                placeholder="Например, gpt-4o-mini"
              />
            </label>
          </div>
          <label className="field">
            <span>Base URL провайдера</span>
            <input
              value={form.baseUrl}
              onChange={(event) => update('baseUrl', event.target.value)}
              maxLength={1000}
              placeholder="https://api.openai.com/v1"
            />
          </label>
          <label className="field">
            <span>API-ключ</span>
            <input
              type="password"
              autoComplete="new-password"
              value={form.apiKey}
              onChange={(event) => update('apiKey', event.target.value)}
              maxLength={4096}
              placeholder={data.apiKeySet ? 'Ключ задан — оставьте пустым, чтобы не менять' : 'Ключ не задан'}
            />
          </label>
          <div className="filter-grid">
            <label className="field">
              <span>Температура (0–2)</span>
              <input
                type="number"
                min={0}
                max={2}
                step={0.1}
                value={form.temperature}
                onChange={(event) => update('temperature', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>maxTokens</span>
              <input
                type="number"
                min={1}
                max={1000000}
                value={form.maxTokens}
                onChange={(event) => update('maxTokens', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Таймаут, сек</span>
              <input
                type="number"
                min={1}
                max={600}
                value={form.timeoutSeconds}
                onChange={(event) => update('timeoutSeconds', event.target.value)}
                required
              />
            </label>
          </div>
        </div>

        <div className="card form-card">
          <h2>Промты</h2>
          <label className="field">
            <span>Системный промт</span>
            <textarea
              value={form.systemPrompt}
              onChange={(event) => update('systemPrompt', event.target.value)}
              rows={3}
            />
          </label>
          <label className="field">
            <span>Промт анализа заявки</span>
            <textarea
              value={form.analysisPrompt}
              onChange={(event) => update('analysisPrompt', event.target.value)}
              rows={3}
            />
          </label>
          <label className="field">
            <span>Промт ответа клиенту</span>
            <textarea
              value={form.replyPrompt}
              onChange={(event) => update('replyPrompt', event.target.value)}
              rows={3}
            />
          </label>
          <label className="field">
            <span>Промт оповещений</span>
            <textarea
              value={form.notificationPrompt}
              onChange={(event) => update('notificationPrompt', event.target.value)}
              rows={3}
            />
          </label>
          <label className="field">
            <span>Промт чата</span>
            <textarea
              value={form.chatPrompt}
              onChange={(event) => update('chatPrompt', event.target.value)}
              rows={3}
            />
          </label>
        </div>

        <div className="card form-card">
          <h2>Поведение</h2>
          <div className="filter-grid">
            <label className="field">
              <span>Режим ответов</span>
              <select
                value={form.replyMode}
                onChange={(event) => update('replyMode', event.target.value as AiReplyMode)}
              >
                {REPLY_MODES.map((value) => (
                  <option key={value} value={value}>
                    {aiReplyModeLabels[value]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Область знаний</span>
              <select
                value={form.knowledgeScope}
                onChange={(event) => update('knowledgeScope', event.target.value as AiKnowledgeScope)}
              >
                {KNOWLEDGE_SCOPES.map((value) => (
                  <option key={value} value={value}>
                    {aiKnowledgeScopeLabels[value]}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Глубина анализа заявок</span>
              <select
                value={form.ticketScope}
                onChange={(event) => update('ticketScope', event.target.value as AiTicketScope)}
              >
                {TICKET_SCOPES.map((value) => (
                  <option key={value} value={value}>
                    {aiTicketScopeLabels[value]}
                  </option>
                ))}
              </select>
            </label>
            {form.ticketScope === 'FROM_DATE' ? (
              <label className="field">
                <span>Анализировать заявки с</span>
                <input
                  type="datetime-local"
                  value={form.ticketsFrom}
                  onChange={(event) => update('ticketsFrom', event.target.value)}
                  required
                />
              </label>
            ) : null}
          </div>
          <div className="toggle-grid">
            <Toggle
              checked={form.analyzeAttachments}
              onChange={(checked) => update('analyzeAttachments', checked)}
              label="Анализировать вложения"
            />
            <Toggle
              checked={form.maskPii}
              onChange={(checked) => update('maskPii', checked)}
              label="Маскировать персональные данные"
            />
            <Toggle
              checked={form.allowStatusChange}
              onChange={(checked) => update('allowStatusChange', checked)}
              label="Разрешить менять статус заявки"
            />
            <Toggle
              checked={form.allowPriorityChange}
              onChange={(checked) => update('allowPriorityChange', checked)}
              label="Разрешить менять приоритет"
            />
            <Toggle
              checked={form.allowChat}
              onChange={(checked) => update('allowChat', checked)}
              label="Разрешить чат с ИИ"
            />
            <Toggle
              checked={form.autoAnalyzeOnCreate}
              onChange={(checked) => update('autoAnalyzeOnCreate', checked)}
              label="Автоанализ новых заявок"
            />
            <Toggle
              checked={form.autoAnalyzeOnMessage}
              onChange={(checked) => update('autoAnalyzeOnMessage', checked)}
              label="Автоанализ при новом сообщении"
            />
          </div>
        </div>

        <div className="card form-card">
          <h2>Лимиты</h2>
          <div className="filter-grid">
            <label className="field">
              <span>Макс. статей (maxArticles)</span>
              <input
                type="number"
                min={1}
                max={100}
                value={form.maxArticles}
                onChange={(event) => update('maxArticles', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Макс. символов знаний</span>
              <input
                type="number"
                min={1}
                max={1000000}
                value={form.maxKnowledgeChars}
                onChange={(event) => update('maxKnowledgeChars', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Макс. символов входа</span>
              <input
                type="number"
                min={1}
                max={1000000}
                value={form.maxInputChars}
                onChange={(event) => update('maxInputChars', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Макс. символов вложения</span>
              <input
                type="number"
                min={0}
                max={1000000}
                value={form.maxAttachmentChars}
                onChange={(event) => update('maxAttachmentChars', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Макс. размер вложения, байт</span>
              <input
                type="number"
                min={0}
                max={104857600}
                value={form.maxAttachmentBytes}
                onChange={(event) => update('maxAttachmentBytes', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Запросов в день</span>
              <input
                type="number"
                min={1}
                max={100000}
                value={form.dailyRequests}
                onChange={(event) => update('dailyRequests', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Токенов в день</span>
              <input
                type="number"
                min={1}
                max={100000000}
                value={form.dailyTokens}
                onChange={(event) => update('dailyTokens', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Токенов в месяц</span>
              <input
                type="number"
                min={1}
                max={1000000000}
                value={form.monthlyTokens}
                onChange={(event) => update('monthlyTokens', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Чатов в день</span>
              <input
                type="number"
                min={1}
                max={100000}
                value={form.chatDailyRequests}
                onChange={(event) => update('chatDailyRequests', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Пакетных анализов в день</span>
              <input
                type="number"
                min={1}
                max={100000}
                value={form.batchDailyRequests}
                onChange={(event) => update('batchDailyRequests', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Размер пакета (maxBatchSize)</span>
              <input
                type="number"
                min={1}
                max={1000}
                value={form.maxBatchSize}
                onChange={(event) => update('maxBatchSize', event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Вариантов ответа (maxVariants)</span>
              <input
                type="number"
                min={1}
                max={5}
                value={form.maxVariants}
                onChange={(event) => update('maxVariants', event.target.value)}
                required
              />
            </label>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving || !form.displayName.trim()}>
            {saving ? 'Сохранение…' : 'Сохранить настройки'}
          </button>
        </div>
      </form>
    </div>
  );
}
