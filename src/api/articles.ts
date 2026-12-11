import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchArticle,
  fetchCommunityArticles,
  fetchMyArticles,
  fetchRecommendedArticles,
  recordArticleView,
  toggleArticleLike,
  toggleArticleSave,
} from '../mock/services';

export const articleKeys = {
  all: ['articles'] as const,
  detail: (articleId: string) =>
    [...articleKeys.all, 'detail', articleId] as const,
  community: () => [...articleKeys.all, 'community'] as const,
  recommended: () => [...articleKeys.all, 'recommended'] as const,
  mine: () => [...articleKeys.all, 'mine'] as const,
};

export function useArticle(articleId: string) {
  return useQuery({
    queryKey: articleKeys.detail(articleId),
    queryFn: () => fetchArticle(articleId),
  });
}

export function useMyArticles() {
  return useQuery({
    queryKey: articleKeys.mine(),
    queryFn: fetchMyArticles,
  });
}

export function useCommunityArticles() {
  return useQuery({
    queryKey: articleKeys.community(),
    queryFn: fetchCommunityArticles,
  });
}

export function useRecommendedArticles() {
  return useQuery({
    queryKey: articleKeys.recommended(),
    queryFn: fetchRecommendedArticles,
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
