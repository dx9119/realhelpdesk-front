import { apiBaseUrl, apiGet, getAuthToken } from './client';
import type { NotificationResponse, PageResponse } from './types';

export interface SseEvent {
  event: string;
  data: string;
  id?: string;
}

/**
 * Разбирает один SSE-блок (событие отделено пустой строкой).
 * Комментарии (`: connected`) и служебные поля игнорируются; несколько
 * строк `data:` склеиваются через перевод строки, как требует формат SSE.
 */
export function parseSseBlock(block: string): SseEvent | null {
  const lines = block.split('\n');
  let event = 'message';
  let id: string | undefined;
  const dataLines: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
    if (!line || line.startsWith(':')) {
      continue;
    }
    const separator = line.indexOf(':');
    const field = separator === -1 ? line : line.slice(0, separator);
    let value = separator === -1 ? '' : line.slice(separator + 1);
    if (value.startsWith(' ')) {
      value = value.slice(1);
    }
    if (field === 'event') {
      event = value;
    } else if (field === 'data') {
      dataLines.push(value);
    } else if (field === 'id') {
      id = value;
    }
  }

  if (dataLines.length === 0) {
    return null;
  }
  return { event, data: dataLines.join('\n'), id };
}

function parseNotification(raw: string): NotificationResponse | null {
  try {
    const parsed = JSON.parse(raw) as NotificationResponse;
    if (parsed && typeof parsed.id === 'number') {
      return parsed;
    }
  } catch {
    // Битое событие пропускаем: поток уведомлений не должен падать из-за одного пакета.
  }
  return null;
}

/**
 * Подключение к SSE-каналу уведомлений. EventSource не умеет передавать
 * заголовок Authorization, поэтому поток читается через fetch + ReadableStream.
 * Промис завершается при закрытии канала сервером или по AbortSignal.
 */
export async function openNotificationStream(
  afterId: number,
  onNotification: (notification: NotificationResponse) => void,
  signal: AbortSignal,
): Promise<void> {
  const token = await getAuthToken();
  const headers: Record<string, string> = { Accept: 'text/event-stream' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBaseUrl}/notifications/stream?afterId=${afterId}&size=10`, {
    headers,
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`SSE-канал недоступен (HTTP ${response.status})`);
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('text/event-stream')) {
    throw new Error('Сервер не открыл SSE-поток');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      buffer = buffer.replace(/\r\n/g, '\n');
      let boundary = buffer.indexOf('\n\n');
      while (boundary >= 0) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const parsed = parseSseBlock(block);
        if (parsed && parsed.event === 'notification') {
          const notification = parseNotification(parsed.data);
          if (notification) {
            onNotification(notification);
          }
        }
        boundary = buffer.indexOf('\n\n');
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * Фолбэк на long polling: один запрос возвращает новые оповещения или
 * пустую страницу по таймауту (25 с). Сигнал отменяет ожидающий запрос.
 */
export async function waitForNotifications(
  afterId: number,
  signal: AbortSignal,
): Promise<NotificationResponse[]> {
  const { data } = await apiGet<PageResponse<NotificationResponse>>(
    `/notifications/wait?afterId=${afterId}&timeoutSec=25&size=10`,
    { signal },
  );
  return data?.content ?? [];
}
