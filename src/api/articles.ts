import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createWork,
  deleteWork,
  fetchArticle,
  fetchCommunityArticles,
  fetchMyWorks,
  fetchRecommendedArticles,
  publishWork,
  recordArticleView,
  toggleArticleLike,
  toggleArticleSave,
  unpublishWork,
  updateWork,
} from '../mock/services';
import type { ListQuery, MyWorksStatus } from '../mock/services';

export const articleKeys = {
  all: ['articles'] as const,
  detail: (articleId: string) =>
    [...articleKeys.all, 'detail', articleId] as const,
  community: (query?: ListQuery) =>
    [...articleKeys.all, 'community', query ?? null] as const,
  recommended: () => [...articleKeys.all, 'recommended'] as const,
  mine: (status: MyWorksStatus = 'published', query?: ListQuery) =>
    [...articleKeys.all, 'mine', status, query ?? null] as const,
};

export function useArticle(articleId: string) {
  return useQuery({
    queryKey: articleKeys.detail(articleId),
    queryFn: () => fetchArticle(articleId),
  });
}

export function useCommunityArticles(query?: ListQuery) {
  return useQuery({
    queryKey: articleKeys.community(query),
    queryFn: () => fetchCommunityArticles(query),
  });
}

export function useRecommendedArticles() {
  return useQuery({
    queryKey: articleKeys.recommended(),
    queryFn: fetchRecommendedArticles,
  });
}

export function useMyWorks(
  status: MyWorksStatus = 'published',
  query?: ListQuery,
) {
  return useQuery({
    queryKey: articleKeys.mine(status, query),
    queryFn: () => fetchMyWorks({ ...query, status }),
  });
}

/** 进入详情页时调用一次：记录 UV（同账号同一天只计一次）。 */
export function useRecordArticleView(articleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => recordArticleView(articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: articleKeys.detail(articleId),
      });
    },
  });
}

export function useToggleArticleSave(articleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => toggleArticleSave(articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: articleKeys.detail(articleId),
      });
    },
  });
}

export function useToggleArticleLike(articleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => toggleArticleLike(articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: articleKeys.detail(articleId),
      });
    },
  });
}

export function useCreateWork() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createWork,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}

export function useUpdateWork(articleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (patch: Parameters<typeof updateWork>[1]) =>
      updateWork(articleId, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}

export function usePublishWork(articleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => publishWork(articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}

export function useUnpublishWork(articleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => unpublishWork(articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}

export function useDeleteWork(articleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => deleteWork(articleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}
