import { QueryClient } from '@tanstack/react-query';

/**
 * 全局 QueryClient。
 * - staleTime：数据在 60s 内被认为是新鲜的，切页面不会重复请求
 * - gcTime：离开页面 10min 后才从内存中回收
 * - retry：移动网络环境下失败重试 2 次
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      retry: 2,
    },
    mutations: {
      retry: 0,
    },
  },
});
