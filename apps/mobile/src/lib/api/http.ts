import { env } from '../../config/env';
import { ApiError, messages, transportMessages } from './errors';

export type HttpRequestInit = RequestInit & { timeoutMs?: number };

export async function http<T>(
  path: string,
  init: HttpRequestInit = {},
): Promise<T> {
  if (!env.apiBaseUrl) {
    throw new ApiError(
      0,
      'API_NOT_CONFIGURED',
      transportMessages.API_NOT_CONFIGURED,
    );
  }
  const { timeoutMs = 15000, ...fetchInit } = init;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (init.signal?.aborted) abort();
  init.signal?.addEventListener('abort', abort);
  const timeout = setTimeout(abort, timeoutMs);
  try {
    const headers = new Headers(init.headers);
    headers.set('Accept', 'application/json');
    const response = await fetch(`${env.apiBaseUrl}${path}`, {
      ...fetchInit,
      signal: controller.signal,
      headers,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => null);
      const code = typeof error?.code === 'string' ? error.code : 'HTTP_ERROR';
      throw new ApiError(
        response.status,
        code,
        messages[code] ?? transportMessages.HTTP_ERROR,
      );
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'NETWORK_ERROR', transportMessages.NETWORK_ERROR);
  } finally {
    clearTimeout(timeout);
    init.signal?.removeEventListener('abort', abort);
  }
}
