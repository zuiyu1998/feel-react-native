import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchArticle,
  publishArticle,
  recordArticleView,
  toggleArticleSave,
} from '../mock/services';
import { impressionKeys } from './impressions';

export const articleKeys = {
  all: ['articles'] as const,
  detail: (articleId: string) =>
    [...articleKeys.all, 'detail', articleId] as const,
};

export function useArticle(articleId: string) {
  return useQuery({
    queryKey: articleKeys.detail(articleId),
    queryFn: () => fetchArticle(articleId),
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

export function usePublishArticle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { title: string; body: string }) =>
      publishArticle(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all });
      queryClient.invalidateQueries({ queryKey: impressionKeys.members() });
    },
  });
}
