import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useBackendScope } from './backendScope';

import {
  listModerationReports,
  listModerationUsers,
  resolveReport,
  setUserRole,
} from './services';
import type { Report, UserRole } from '../mock/types';

export const moderationKeys = {
  all: ['moderation'] as const,
  reports: (status: Report['status']) =>
    [...moderationKeys.all, 'reports', status] as const,
};

export function useModerationReports(status: Report['status'] = 'pending') {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...moderationKeys.reports(status), scope],
    queryFn: () => listModerationReports({ status }),
  });
}

export function useModerationUsers(role?: UserRole) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...[...moderationKeys.all, 'users', role ?? 'all'], scope],
    queryFn: () => listModerationUsers({ role }),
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
