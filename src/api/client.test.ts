import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiGet, apiSend, errorMessage, setTokenProvider, setUnauthorizedHandler } from './client';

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

  it('throws ApiError with problem detail', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { detail: 'Bad input' }));
    await expect(apiGet('/x')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Bad input',
    });
  });

  it('calls unauthorized handler on 401', async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    await expect(apiGet('/secret')).rejects.toBeInstanceOf(ApiError);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('apiSend posts JSON body', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await apiSend<void>('POST', '/x', { a: 1 });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ a: 1 }));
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
});
