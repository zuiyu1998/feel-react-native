import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useBackendScope } from './backendScope';

import {
  fetchCommunityMembers,
  fetchPersonDetail,
  resetMockData,
  sendFeedback,
} from './services';
import type { ReactionKind } from '../mock/types';

export const impressionKeys = {
  all: ['impressions'] as const,
  members: () => [...impressionKeys.all, 'members'] as const,
  person: (userId: string) =>
    [...impressionKeys.all, 'person', userId] as const,
};

export function useCommunityMembers() {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...impressionKeys.members(), scope],
    queryFn: fetchCommunityMembers,
  });
}

export function usePersonDetail(userId: string) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...impressionKeys.person(userId), scope],
    queryFn: () => fetchPersonDetail(userId),
  });
}

export function useFeedback() {
  const scope = useBackendScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, kind }: { userId: string; kind: ReactionKind }) =>
      sendFeedback(userId, kind),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: impressionKeys.members() });
      queryClient.invalidateQueries({
        queryKey: [...impressionKeys.person(variables.userId), scope],
      });
    },
  });
}

export function useResetMockData() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: resetMockData,
    onSuccess: () => {
      queryClient.clear();
    },
  });
}
