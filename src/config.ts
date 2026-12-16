/**
 * 本地客户端配置（可提交到仓库的默认值）。
 *
 * - 默认后端地址：可在「设置 → 后端（数据来源）」运行时覆盖并持久化；
 *   本文件只决定首次安装/恢复默认时的地址。
 * - 默认指向线上后端 139.196.201.132:8080；本地调试可改为
 *   http://10.0.2.2:8080/api/v1（模拟器访问宿主机）或局域网 IP。
 */
export const APP_CONFIG = {
  defaultApiBaseUrl: 'http://139.196.201.132:8080/api/v1',
  requestTimeoutMs: 15_000,
} as const;

export const DEFAULT_API_BASE_URL = APP_CONFIG.defaultApiBaseUrl;
