import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  ApiError,
  apiDelete,
  apiDownload,
  apiGet,
  apiSend,
  apiUpload,
  errorMessage,
  setTokenProvider,
  setUnauthorizedHandler,
} from './client';

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

describe('client', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setTokenProvider(async () => undefined);
    setUnauthorizedHandler(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends Bearer token and returns data + etag', async () => {
    setTokenProvider(async () => 'token-123');
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 1 }, { ETag: 'W/"1"' }));

    const result = await apiGet<{ id: number }>('/things');
    expect(result.data).toEqual({ id: 1 });
    expect(result.etag).toBe('W/"1"');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/things');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token-123');
  });

  it('omits Authorization when there is no token', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await apiGet('/public');

    const [, init] = fetchMock.mock.calls[0];
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it('throws ApiError with problem detail', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { detail: 'Bad input' }));
    await expect(apiGet('/x')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Bad input',
    });
  });

  it('keeps problem undefined for non-JSON error bodies', async () => {
    fetchMock.mockResolvedValue(new Response('upstream error', { status: 503, headers: { 'content-type': 'text/plain' } }));

    await expect(apiGet('/x')).rejects.toMatchObject({
      name: 'ApiError',
      status: 503,
      message: 'Ошибка запроса (HTTP 503)',
      problem: undefined,
    });
  });

  it('keeps problem undefined when the JSON error body is malformed', async () => {
    fetchMock.mockResolvedValue(new Response('{broken', { status: 400, headers: { 'content-type': 'application/json' } }));

    await expect(apiGet('/x')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      problem: undefined,
    });
  });

  it('calls unauthorized handler on 401', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    await expect(apiGet('/secret')).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('does not call unauthorized handler on non-401 errors', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse(500, { detail: 'boom' }));

    await expect(apiGet('/x')).rejects.toBeInstanceOf(ApiError);
    expect(handler).not.toHaveBeenCalled();
  });

  it('tolerates 401 without a registered handler', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    await expect(apiGet('/secret')).rejects.toBeInstanceOf(ApiError);
  });

  it('apiSend posts JSON body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await apiSend<void>('POST', '/x', { a: 1 });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
  });

  it('apiSend forwards custom headers and keeps them alongside Content-Type', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await apiSend<void>('PATCH', '/x', { a: 2 }, { 'If-Match': 'W/"3"' });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('PATCH');
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      'If-Match': 'W/"3"',
      Accept: 'application/json',
    });
  });

  it('apiSend without body does not set Content-Type', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await apiSend<void>('POST', '/x');

    const [, init] = fetchMock.mock.calls[0];
    expect(init.body).toBeUndefined();
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined();
  });

  it('returns undefined for 204 and empty 200 bodies', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(apiGet('/empty')).resolves.toEqual({ data: undefined, etag: null });

    fetchMock.mockResolvedValueOnce(new Response('', { status: 200 }));
    await expect(apiGet('/empty')).resolves.toEqual({ data: undefined, etag: null });
  });

  it('wraps malformed successful JSON body into ApiError', async () => {
    fetchMock.mockResolvedValue(new Response('{broken', { status: 200, headers: { 'content-type': 'application/json' } }));

    await expect(apiGet('/x')).rejects.toMatchObject({
      name: 'ApiError',
      status: 200,
      problem: { code: 'INVALID_RESPONSE' },
    });
  });

  it('wraps body read failures into ApiError', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: () => Promise.reject(new TypeError('terminated')),
    });

    await expect(apiGet('/x')).rejects.toMatchObject({
      name: 'ApiError',
      status: 200,
      problem: { code: 'NETWORK_ERROR' },
    });
  });

  it('apiUpload sends FormData without explicit Content-Type', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { id: 9 }));
    const formData = new FormData();
    formData.append('file', 'data');

    const result = await apiUpload<{ id: number }>('/upload', formData);

    expect(result).toEqual({ id: 9 });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe(formData);
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined();
  });

  it('apiDelete issues DELETE without body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await apiDelete('/things/1');

    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('DELETE');
    expect(init.body).toBeUndefined();
  });

  it('apiDownload returns a Blob', async () => {
    fetchMock.mockResolvedValue(new Response('file-bytes', { status: 200, headers: { 'content-type': 'text/plain' } }));

    const blob = await apiDownload('/files/1');

    expect(blob).toBeInstanceOf(Blob);
    expect(blob.size).toBe('file-bytes'.length);
  });

  it('forwards AbortSignal to fetch', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    const controller = new AbortController();

    await apiGet('/x', { signal: controller.signal });

    const [, init] = fetchMock.mock.calls[0];
    expect(init.signal).toBe(controller.signal);
  });

  it('wraps network failures into ApiError with NETWORK_ERROR code', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(apiGet('/x')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: 'Не удалось выполнить запрос: нет связи с сервером',
      problem: { code: 'NETWORK_ERROR' },
    });
  });

  it('propagates AbortError as-is', async () => {
    const abortError = new DOMException('Aborted', 'AbortError');
    fetchMock.mockRejectedValue(abortError);

    await expect(apiGet('/x')).rejects.toBe(abortError);
  });

  it('keeps the original ApiError when the unauthorized handler throws', async () => {
    const handler = vi.fn(() => {
      throw new Error('handler failure');
    });
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse(401, { detail: 'Токен истёк' }));

    await expect(apiGet('/secret')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Токен истёк',
    });
    expect(handler).toHaveBeenCalledOnce();
  });

  it('errorMessage formats field errors, code and plain errors', () => {
    expect(
      errorMessage(new ApiError(400, { errors: { name: 'обязательное' } })),
    ).toBe('name: обязательное');
    expect(errorMessage(new ApiError(404, { detail: 'Не найдено', code: 'NOT_FOUND' }))).toBe(
      'Не найдено (NOT_FOUND)',
    );
    expect(errorMessage(new ApiError(500))).toBe('Ошибка запроса (HTTP 500)');
    expect(errorMessage(new Error('plain'))).toBe('plain');
    expect(errorMessage('other')).toBe('Неизвестная ошибка');
  });

  it('errorMessage ignores empty errors map and falls back to title', () => {
    expect(errorMessage(new ApiError(400, { detail: 'bad', errors: {} }))).toBe('bad');
    expect(errorMessage(new ApiError(400, { title: 'Bad', code: 'X' }))).toBe('Bad (X)');
  });
});
