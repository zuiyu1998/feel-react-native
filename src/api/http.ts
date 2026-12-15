import AsyncStorage from '@react-native-async-storage/async-storage';

import { useSettingsStore } from '../state/settingsStore';

/**
 * 极简 HTTP 客户端：统一拼接 baseURL、超时、鉴权头、错误体。
 * baseURL 来自设置（useSettingsStore.apiBaseUrl），可随时在设置页修改。
 */

const REQUEST_TIMEOUT_MS = 15_000;
const TOKEN_KEY = 'feel/auth-token';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code = 'error') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

let memoryToken: string | null = null;
let tokenLoaded = false;

export async function getAuthToken(): Promise<string | null> {
  if (!tokenLoaded) {
    try {
      memoryToken = await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
      memoryToken = null;
    }
    tokenLoaded = true;
  }
  return memoryToken;
}

export async function setAuthToken(token: string | null): Promise<void> {
  memoryToken = token;
  tokenLoaded = true;
  try {
    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } else {
      await AsyncStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // 仅内存保存失败也允许继续使用（下一次请求需重新登录）
  }
}

export function getApiBaseUrl(): string {
  return normalizeBaseUrl(useSettingsStore.getState().apiBaseUrl);
}

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** multipart 表单；与 body 互斥 */
  formData?: FormData;
  /** 是否附带 Authorization（默认 true） */
  auth?: boolean;
  /** 覆盖 baseURL（设置页测试连接用） */
  baseUrl?: string;
  /** 覆盖 token（设置页测试用） */
  skipAuth?: boolean;
};

function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, unknown>,
) {
  const normalized = normalizeBaseUrl(baseUrl);
  const search = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        search.append(key, String(value));
      }
    }
  }
  const qs = search.toString();
  return `${normalized}${path}${qs ? `?${qs}` : ''}`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
  query?: Record<string, unknown>,
): Promise<T> {
  const baseUrl = options.baseUrl ?? getApiBaseUrl();
  const url = buildUrl(baseUrl, path, query);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = { Accept: 'application/json' };

    if (options.auth !== false && !options.skipAuth) {
      const token = await getAuthToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    let body: RequestInit['body'];
    if (options.formData) {
      body = options.formData;
    } else if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.body);
    }

    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method ?? 'GET',
        headers,
        body,
        signal: controller.signal,
      });
    } catch (error) {
      const reason =
        error instanceof Error && error.name === 'AbortError'
          ? '请求超时'
          : '网络不可达';
      throw new ApiError(`无法连接后端（${reason}）：${baseUrl}`, 0, 'network');
    }

    if (response.status === 204) {
      return undefined as T;
    }

    let payload: unknown = null;
    const text = await response.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      const data = (payload ?? {}) as { code?: string; message?: string };
      throw new ApiError(
        data.message || `请求失败（${response.status}）`,
        response.status,
        data.code || 'error',
      );
    }

    return payload as T;
  } finally {
    clearTimeout(timeoutId);
  }
}

/** 设置页「测试连接」：请求 /session，不依赖本地 token。 */
export async function testBackendConnection(
  baseUrl: string,
): Promise<{ ok: boolean; message: string }> {
  try {
    const session = await apiRequest<{
      signedIn?: boolean;
      user?: { nickname?: string } | null;
    }>('/session', { baseUrl, auth: false });
    return {
      ok: true,
      message: session?.user?.nickname
        ? `已连接 · 当前账号 ${session.user.nickname}`
        : '已连接 · 当前为游客会话',
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : '连接失败',
    };
  }
}
