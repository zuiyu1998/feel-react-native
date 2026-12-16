import { useSettingsStore } from '../state/settingsStore';

/**
 * 当前后端作用域（mock/http + baseURL）。加入 query key 后，
 * 切换数据来源或修改后端地址会让所有查询自动换 key 重新请求，
 * 避免保留上一个后端的缓存结果。
 */
export function useBackendScope(): string {
  return useSettingsStore(
    state =>
      `${state.backendMode}:${state.apiBaseUrl.trim().replace(/\/+$/, '')}`,
  );
}
