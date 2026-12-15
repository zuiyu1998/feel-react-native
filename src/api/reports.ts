import { useMutation, useQueryClient } from '@tanstack/react-query';

import { reportComment, reportWork } from '../mock/services';

/** 举报作品（v4.0）。 */
export function useReportWork() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      articleId,
      reason,
    }: {
      articleId: string;
      reason: string;
    }) => reportWork(articleId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

/** 举报评论（v3.0）。 */
export function useReportComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      commentId,
      reason,
    }: {
      commentId: string;
      reason: string;
    }) => reportComment(commentId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}
