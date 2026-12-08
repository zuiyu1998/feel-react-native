import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchCommunityMembers,
  fetchPersonDetail,
  resetMockData,
  sendFeedback,
} from '../mock/services';
import type { ReactionKind } from '../mock/types';

export const impressionKeys = {
  all: ['impressions'] as const,
  members: () => [...impressionKeys.all, 'members'] as const,
  person: (userId: string) =>
    [...impressionKeys.all, 'person', userId] as const,
};

export function useCommunityMembers() {
  return useQuery({
    queryKey: impressionKeys.members(),
    queryFn: fetchCommunityMembers,
  });
}

export function usePersonDetail(userId: string) {
  return useQuery({
    queryKey: impressionKeys.person(userId),
    queryFn: () => fetchPersonDetail(userId),
  });
}

export function useFeedback() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, kind }: { userId: string; kind: ReactionKind }) =>
      sendFeedback(userId, kind),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: impressionKeys.members() });
      queryClient.invalidateQueries({
        queryKey: impressionKeys.person(variables.userId),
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
