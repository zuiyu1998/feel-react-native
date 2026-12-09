import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  addComment,
  deleteComment,
  fetchArticleComments,
} from '../mock/services';

export const commentKeys = {
  all: ['comments'] as const,
  article: (articleId: string) =>
    [...commentKeys.all, 'article', articleId] as const,
};

export function useArticleComments(articleId: string) {
  return useQuery({
    queryKey: commentKeys.article(articleId),
    queryFn: () => fetchArticleComments(articleId),
  });
}

export function useAddComment(articleId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      body,
      parentId,
    }: {
      body: string;
      parentId?: string | null;
    }) => addComment(articleId, body, parentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: string) => deleteComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
}
