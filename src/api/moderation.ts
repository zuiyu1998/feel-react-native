import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  listModerationReports,
  resolveReport,
  setUserRole,
} from '../mock/services';
import type { Report, UserRole } from '../mock/types';
import { useQuery } from '@tanstack/react-query';

export const moderationKeys = {
  all: ['moderation'] as const,
  reports: (status: Report['status']) =>
    [...moderationKeys.all, 'reports', status] as const,
};

export function useModerationReports(status: Report['status'] = 'pending') {
  return useQuery({
    queryKey: moderationKeys.reports(status),
    queryFn: () => listModerationReports({ status }),
  });
}

export function useResolveReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      reportId,
      decision,
      note,
    }: {
      reportId: string;
      decision: 'dismiss' | 'delete_comment' | 'delete_work';
      note?: string | null;
    }) => resolveReport(reportId, decision, note),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

export function useSetUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: UserRole }) =>
      setUserRole(userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}
