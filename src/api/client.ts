import type { ProblemDetail } from './types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '/api/v1';

/** Базовый путь API: используется также SSE-клиентом уведомлений. */
export const apiBaseUrl = API_BASE;

export class ApiError extends Error {
  readonly status: number;
  readonly problem?: ProblemDetail;

  constructor(status: number, problem?: ProblemDetail) {
    super(problem?.detail || problem?.title || `Ошибка запроса (HTTP ${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }
}

type TokenProvider = () => Promise<string | undefined>;

let tokenProvider: TokenProvider = async () => undefined;

export function setTokenProvider(provider: TokenProvider): void {
  tokenProvider = provider;
}

/** Текущий access-токен для запросов вне стандартного JSON-клиента (SSE). */
export async function getAuthToken(): Promise<string | undefined> {
  return tokenProvider();
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | undefined;

/**
 * Реакция на 401: сессия больше не действительна (токен отозван/истёк).
 * Обработчик сбрасывает локальное состояние авторизации, чтобы приложение не
 * продолжало работать с недействительным токеном.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | undefined): void {
  unauthorizedHandler = handler;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

function isAbortError(error: unknown): boolean {
  // DOMException может не наследовать Error в отдельных окружениях (jsdom),
  // поэтому проверяем имя свойства, а не instanceof.
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError';
}

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const token = await tokenProvider();
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: options.signal,
    });
  } catch (cause) {
    // Отмену пробрасываем как есть: по ней вызывающий код отличает отмену от сбоя.
    if (isAbortError(cause)) {
      throw cause;
    }
    throw new ApiError(0, {
      title: 'Сервер недоступен',
      detail: 'Не удалось выполнить запрос: нет связи с сервером',
      code: 'NETWORK_ERROR',
    });
  }

  if (!response.ok) {
    if (response.status === 401) {
      try {
        unauthorizedHandler?.();
      } catch {
        // Сбой обработчика не должен подменять исходную ошибку запроса.
      }
    }
    let problem: ProblemDetail | undefined;
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('json')) {
      try {
        problem = (await response.json()) as ProblemDetail;
      } catch {
        problem = undefined;
      }
    }
    throw new ApiError(response.status, problem);
  }

  return response;
}

export interface ApiResult<T> {
  data: T;
  etag: string | null;
}

async function readJson<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  let text: string;
  try {
    text = await response.text();
  } catch (cause) {
    if (isAbortError(cause)) {
      throw cause;
    }
    throw new ApiError(response.status, {
      title: 'Обрыв соединения',
      detail: 'Не удалось прочитать ответ сервера',
      code: 'NETWORK_ERROR',
    });
  }
  if (!text) {
    return undefined as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError(response.status, {
      title: 'Некорректный ответ сервера',
      detail: 'Сервер вернул ответ в неожиданном формате',
      code: 'INVALID_RESPONSE',
    });
  }
}

export async function apiGet<T>(path: string, options?: { signal?: AbortSignal }): Promise<ApiResult<T>> {
  const response = await request(path, { signal: options?.signal });
  return { data: await readJson<T>(response), etag: response.headers.get('ETag') };
}

export async function apiSend<T>(
  method: string,
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<ApiResult<T>> {
  const response = await request(path, { method, body, headers });
  return { data: await readJson<T>(response), etag: response.headers.get('ETag') };
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  const response = await request(path, { method: 'POST', formData });
  return readJson<T>(response);
}

export async function apiDelete(path: string): Promise<void> {
  await request(path, { method: 'DELETE' });
}

export async function apiDownload(path: string): Promise<Blob> {
  const response = await request(path);
  return response.blob();
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const problem = error.problem;
    if (problem?.errors && Object.keys(problem.errors).length > 0) {
      return Object.entries(problem.errors)
        .map(([field, message]) => `${field}: ${message}`)
        .join('; ');
    }
    if (problem?.code) {
      return `${error.message} (${problem.code})`;
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Неизвестная ошибка';
}
