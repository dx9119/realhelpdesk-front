import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setTokenProvider } from './client';
import { openNotificationStream, parseSseBlock, waitForNotifications } from './notifications';
import type { NotificationResponse } from './types';

function sseResponse(chunks: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, { status: 200, headers: { 'content-type': 'text/event-stream' } });
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('parseSseBlock', () => {
  it('разбирает событие notification с JSON-данными', () => {
    const parsed = parseSseBlock('event: notification\ndata: {"id":7,"read":false}');
    expect(parsed).toEqual({ event: 'notification', data: '{"id":7,"read":false}', id: undefined });
  });

  it('игнорирует комментарии и пустые блоки', () => {
    expect(parseSseBlock(': connected')).toBeNull();
    expect(parseSseBlock('')).toBeNull();
  });

  it('склеивает несколько строк data и поддерживает CRLF', () => {
    const parsed = parseSseBlock('event: notification\r\ndata: line1\r\ndata: line2\r\nid: 5');
    expect(parsed).toEqual({ event: 'notification', data: 'line1\nline2', id: '5' });
  });

  it('по умолчанию использует тип события message', () => {
    expect(parseSseBlock('data: hello')).toEqual({ event: 'message', data: 'hello', id: undefined });
  });
});

describe('openNotificationStream', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setTokenProvider(async () => 'stream-token');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('читает события из потока, склеивая разорванные чанки', async () => {
    const received: NotificationResponse[] = [];
    fetchMock.mockResolvedValue(
      sseResponse([
        'event: notification\ndata: {"id":',
        '7,"read":false}\n\n',
        'event: notification\ndata: {broken\n\n',
        'event: heartbeat\ndata: {"id":8}\n\n',
        ': connected\n\n',
        'event: notification\ndata: {"id":9,"read":true}\n\n',
      ]),
    );

    await openNotificationStream(5, (notification) => received.push(notification), new AbortController().signal);

    expect(received).toEqual([
      { id: 7, read: false },
      { id: 9, read: true },
    ]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/notifications/stream?afterId=5&size=10');
    expect(init.headers).toMatchObject({
      Accept: 'text/event-stream',
      Authorization: 'Bearer stream-token',
    });
  });

  it('не отправляет Authorization без токена', async () => {
    setTokenProvider(async () => undefined);
    fetchMock.mockResolvedValue(sseResponse(['event: notification\ndata: {"id":1}\n\n']));

    await openNotificationStream(0, () => {}, new AbortController().signal);

    const [, init] = fetchMock.mock.calls[0];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('падает с ошибкой при недоступном канале', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

    await expect(openNotificationStream(0, () => {}, new AbortController().signal)).rejects.toThrow(
      'SSE-канал недоступен (HTTP 503)',
    );
  });

  it('падает с ошибкой при ответе без тела', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200, headers: { 'content-type': 'text/event-stream' } }));

    await expect(openNotificationStream(0, () => {}, new AbortController().signal)).rejects.toThrow(
      'SSE-канал недоступен (HTTP 200)',
    );
  });

  it('падает с ошибкой, если сервер вернул не text/event-stream', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));

    await expect(openNotificationStream(0, () => {}, new AbortController().signal)).rejects.toThrow(
      'Сервер не открыл SSE-поток',
    );
  });

  it('прерывает чтение по AbortSignal', async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation((_url: string, init?: RequestInit) => {
      const signal = init?.signal;
      if (signal?.aborted) {
        return Promise.reject(new DOMException('Aborted', 'AbortError'));
      }
      return new Promise<Response>((_resolve, reject) => {
        signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const promise = openNotificationStream(0, () => {}, controller.signal);
    controller.abort();

    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('waitForNotifications', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setTokenProvider(async () => 'poll-token');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('возвращает новые оповещения из long polling', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, { content: [{ id: 4, read: false }, { id: 5, read: true }] }),
    );

    const items = await waitForNotifications(3, new AbortController().signal);

    expect(items).toEqual([{ id: 4, read: false }, { id: 5, read: true }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/notifications/wait?afterId=3&timeoutSec=25&size=10');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer poll-token');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('возвращает пустой массив при пустом ответе', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));

    await expect(waitForNotifications(0, new AbortController().signal)).resolves.toEqual([]);
  });

  it('пробрасывает ошибку API', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { detail: 'Unauthorized' }));

    await expect(waitForNotifications(0, new AbortController().signal)).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
    });
  });
});
