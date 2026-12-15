import axios from 'axios';
import type { AxiosError, AxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { APP_CONFIG } from '../config';
import { useSettingsStore } from '../state/settingsStore';

/**
 * 后端 HTTP 客户端（axios 实现）：
 *  - baseURL 来自设置（useSettingsStore.apiBaseUrl），可随时在设置页修改；
 *  - 统一超时（15s）、Bearer token、错误体 { code, message } → ApiError；
 *  - multipart（FormData）直接交给 axios，不手动设置 Content-Type。
 */

const REQUEST_TIMEOUT_MS = APP_CONFIG.requestTimeoutMs;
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
  /** 跳过鉴权头（设置页测试用） */
  skipAuth?: boolean;
};

function buildUrl(
  baseUrl: string,
  path: string,
  query?: Record<string, unknown>,
): string {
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

function parseErrorPayload(data: unknown): { code?: string; message?: string } {
  if (typeof data === 'string') {
    try {
      return JSON.parse(data) as { code?: string; message?: string };
    } catch {
      return {};
    }
  }
  if (data && typeof data === 'object') {
    return data as { code?: string; message?: string };
  }
  return {};
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
  query?: Record<string, unknown>,
): Promise<T> {
  const baseUrl = options.baseUrl ?? getApiBaseUrl();
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (options.auth !== false && !options.skipAuth) {
    const token = await getAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const config: AxiosRequestConfig = {
    method: options.method ?? 'GET',
    url: buildUrl(baseUrl, path, query),
    headers,
    timeout: REQUEST_TIMEOUT_MS,
  };

  if (options.formData) {
    // FormData 交给 axios / RN 自动生成 multipart boundary
    config.data = options.formData;
  } else if (options.body !== undefined) {
    config.data = options.body;
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await axios.request<T>(config);
    if (response.status === 204) {
      return undefined as T;
    }
    return response.data as T;
  } catch (error) {
    const axiosError = error as AxiosError<unknown>;

    if (axiosError?.response) {
      const { status, data } = axiosError.response;
      const payload = parseErrorPayload(data);
      throw new ApiError(
        payload.message || `请求失败（${status}）`,
        status,
        payload.code || 'error',
      );
    }

    const isTimeout =
      axiosError?.code === 'ECONNABORTED' ||
      axiosError?.code === 'ETIMEDOUT' ||
      axiosError?.code === 'ERR_CANCELED';

    throw new ApiError(
      `无法连接后端（${isTimeout ? '请求超时' : '网络不可达'}）：${baseUrl}`,
      0,
      'network',
    );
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
