import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  advanceDay,
  fetchMyArticles,
  fetchMyBadges,
  simulateReads,
} from '../mock/services';

export const devKeys = {
  all: ['dev'] as const,
  articles: () => [...devKeys.all, 'articles'] as const,
  badges: () => [...devKeys.all, 'badges'] as const,
};

/**
 * 开发面板模拟阅读 / 推进 1 天会同时影响文章统计、徽章墙、用户详情与社区成员卡片，
 * 这里直接全量失效，避免某一页显示旧数据（真机联调时踩过）。
 */
function invalidateEverything(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries();
}

/** 模拟 N 次阅读（开发面板用）。 */
export function useSimulateReads() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      articleId,
      count,
    }: {
      articleId: string;
      count: number;
    }) => simulateReads(articleId, count),
    onSuccess: () => invalidateEverything(queryClient),
  });
}

/** 推进 1 天：按 T+1 口径扫描规则并派发。 */
export function useAdvanceDay() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: advanceDay,
    onSuccess: () => invalidateEverything(queryClient),
  });
}

export function useMyArticles() {
  return useQuery({
    queryKey: devKeys.articles(),
    queryFn: fetchMyArticles,
  });
}

export function useMyBadges() {
  return useQuery({
    queryKey: devKeys.badges(),
    queryFn: fetchMyBadges,
  });
}
