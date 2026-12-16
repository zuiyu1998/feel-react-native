import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useBackendScope } from './backendScope';

import {
  addComment,
  deleteComment,
  fetchArticleComments,
  toggleCommentLike,
  updateComment,
} from './services';
import type { ListQuery } from './services';

export const commentKeys = {
  all: ['comments'] as const,
  article: (articleId: string, query?: ListQuery) =>
    [...commentKeys.all, 'article', articleId, query ?? null] as const,
};

export function useArticleComments(articleId: string, query?: ListQuery) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...commentKeys.article(articleId, query), scope],
    queryFn: () => fetchArticleComments(articleId, query),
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

/** 编辑自己的评论（v3.0）。 */
export function useUpdateComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ commentId, body }: { commentId: string; body: string }) =>
      updateComment(commentId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
}

/** 评论点赞切换（v3.0）。 */
export function useToggleCommentLike() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: string) => toggleCommentLike(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentKeys.all });
    },
  });
}
