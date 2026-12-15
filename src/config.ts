/**
 * 本地客户端配置（可提交到仓库的默认值）。
 *
 * - 默认后端地址：可在「设置 → 后端（数据来源）」运行时覆盖并持久化；
 *   本文件只决定首次安装/恢复默认时的地址。
 * - 模拟器访问宿主机用 10.0.2.2；真机改为电脑局域网 IP；线上使用 HTTPS。
 */
export const APP_CONFIG = {
  defaultApiBaseUrl: 'http://10.0.2.2:8080/api/v1',
  requestTimeoutMs: 15_000,
} as const;

export const DEFAULT_API_BASE_URL = APP_CONFIG.defaultApiBaseUrl;
