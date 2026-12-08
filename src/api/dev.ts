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

/** 模拟 N 次阅读（开发面板用）。 */
export function useSimulateReads() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ articleId, count }: { articleId: string; count: number }) =>
      simulateReads(articleId, count),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: devKeys.all });
    },
  });
}

/** 推进 1 天：按 T+1 口径扫描规则并派发。 */
export function useAdvanceDay() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: advanceDay,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: devKeys.all });
    },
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
