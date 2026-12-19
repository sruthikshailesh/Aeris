interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

export class ApiError extends Error {
  status?: number;
  url: string;

  constructor(message: string, url: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.url = url;
    this.status = status;
  }
}

export interface FetchJsonOptions {
  signal?: AbortSignal;
  ttlMs?: number;
  forceRefresh?: boolean;
  headers?: Record<string, string>;
}

export async function fetchJson<T>(
  url: string,
  options: FetchJsonOptions = {}
): Promise<T> {
  const { signal, ttlMs = 5 * 60 * 1000, forceRefresh = false, headers } = options;

  if (!forceRefresh && ttlMs > 0) {
    const cached = memoryCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      signal,
      headers: {
        Accept: 'application/json',
        ...headers,
      },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Unable to reach the weather data service. Check your connection and try again.',
      url
    );
  }

  if (!response.ok) {
    throw new ApiError(
      `Weather service returned HTTP ${response.status}.`,
      url,
      response.status
    );
  }

  let data: T;
  try {
    data = (await response.json()) as T;
  } catch {
    throw new ApiError('Received an unexpected response format from the server.', url, response.status);
  }

  if (ttlMs > 0) {
    memoryCache.set(url, { value: data, expiresAt: Date.now() + ttlMs });
  }

  return data;
}

export function clearApiCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
    return;
  }
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}
