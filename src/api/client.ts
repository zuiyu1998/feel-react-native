/**
 * 极简 HTTP 客户端：统一拼接 baseURL、超时、错误类型。
 * 真实项目里可以换成 axios / ky / fetch 封装，接口保持不变即可。
 */
export const API_BASE_URL = 'https://jsonplaceholder.typicode.com';

const REQUEST_TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...init.headers,
      },
    });

    if (!response.ok) {
      throw new ApiError(
        `请求失败（${response.status} ${response.statusText}）`,
        response.status,
      );
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}
