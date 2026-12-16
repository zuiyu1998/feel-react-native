import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useBackendScope } from './backendScope';
import {
  archiveCommunity,
  createAnnouncement,
  createCommunity,
  deleteAnnouncement,
  fetchAnnouncements,
  fetchCommunities,
  fetchCommunity,
  fetchCommunityBans,
  fetchCommunityMemberLeaderboard,
  fetchCommunityMembersOf,
  fetchCommunityStats,
  fetchCommunityWorkLeaderboard,
  fetchCommunityWorks,
  fetchDiscoverCommunities,
  fetchMyCommunities,
  joinCommunity,
  leaveCommunity,
  muteCommunityMember,
  pinCommunityWork,
  removeCommunityMember,
  transferCommunityOwner,
  unarchiveCommunity,
  unbanCommunityMember,
  unmuteCommunityMember,
  unpinCommunityWork,
  updateAnnouncement,
  updateCommunity,
  updateCommunityMemberRole,
  banCommunityMember,
} from './services';
import type { ListQuery } from './services';
import type { CommunityRole, ContentKind } from '../mock/types';

export const communityKeys = {
  all: ['communities'] as const,
  list: (query?: ListQuery & { q?: string }) =>
    [...communityKeys.all, 'list', query ?? null] as const,
  mine: () => [...communityKeys.all, 'mine'] as const,
  detail: (communityId: string) =>
    [...communityKeys.all, 'detail', communityId] as const,
  members: (
    communityId: string,
    options?: ListQuery & { role?: CommunityRole; q?: string },
  ) => [...communityKeys.all, 'members', communityId, options ?? null] as const,
  works: (
    communityId: string,
    options?: ListQuery & {
      kind?: ContentKind;
      feed?: 'latest' | 'pinned' | 'featured';
      q?: string;
    },
  ) => [...communityKeys.all, 'works', communityId, options ?? null] as const,
  stats: (communityId: string) =>
    [...communityKeys.all, 'stats', communityId] as const,
  announcements: (communityId: string) =>
    [...communityKeys.all, 'announcements', communityId] as const,
  bans: (communityId: string, query?: ListQuery) =>
    [...communityKeys.all, 'bans', communityId, query ?? null] as const,
  discover: (limit: number) =>
    [...communityKeys.all, 'discover', limit] as const,
  memberLeaderboard: (
    communityId: string,
    options?: { window?: 'all' | '7d' | '30d'; limit?: number },
  ) =>
    [
      ...communityKeys.all,
      'leaderboard-members',
      communityId,
      options ?? null,
    ] as const,
  workLeaderboard: (
    communityId: string,
    options?: { window?: 'all' | '7d' | '30d'; limit?: number },
  ) =>
    [
      ...communityKeys.all,
      'leaderboard-works',
      communityId,
      options ?? null,
    ] as const,
};

export function useCommunities(query?: ListQuery & { q?: string }) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.list(query), scope],
    queryFn: () => fetchCommunities(query),
  });
}

export function useMyCommunities(enabled = true) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.mine(), scope],
    queryFn: fetchMyCommunities,
    enabled,
  });
}

export function useCommunity(communityId: string) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.detail(communityId), scope],
    queryFn: () => fetchCommunity(communityId),
    enabled: !!communityId,
  });
}

export function useCommunityMembersOf(
  communityId: string,
  options?: ListQuery & { role?: CommunityRole; q?: string },
) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.members(communityId, options), scope],
    queryFn: () => fetchCommunityMembersOf(communityId, options),
    enabled: !!communityId,
  });
}

export function useCommunityWorks(
  communityId: string,
  options?: ListQuery & {
    kind?: ContentKind;
    feed?: 'latest' | 'pinned' | 'featured';
    q?: string;
  },
) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.works(communityId, options), scope],
    queryFn: () => fetchCommunityWorks(communityId, options),
    enabled: !!communityId,
  });
}

export function useCommunityStats(communityId: string) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.stats(communityId), scope],
    queryFn: () => fetchCommunityStats(communityId),
    enabled: !!communityId,
  });
}

export function useAnnouncements(communityId: string) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.announcements(communityId), scope],
    queryFn: () => fetchAnnouncements(communityId),
    enabled: !!communityId,
  });
}

function useCommunityMutation<TVariables, TData = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
) {
  const queryClient = useQueryClient();
  return useMutation<TData, Error, TVariables>({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

export function useJoinCommunity() {
  return useCommunityMutation((communityId: string) =>
    joinCommunity(communityId),
  );
}

export function useLeaveCommunity() {
  return useCommunityMutation((communityId: string) =>
    leaveCommunity(communityId),
  );
}

export function useCreateCommunity() {
  return useCommunityMutation((input: Parameters<typeof createCommunity>[0]) =>
    createCommunity(input),
  );
}

export function useUpdateCommunity() {
  return useCommunityMutation(
    (variables: {
      communityId: string;
      patch: Parameters<typeof updateCommunity>[1];
    }) => updateCommunity(variables.communityId, variables.patch),
  );
}

export function useUpdateCommunityMemberRole() {
  return useCommunityMutation(
    (variables: {
      communityId: string;
      userId: string;
      role: 'member' | 'moderator' | 'admin';
    }) =>
      updateCommunityMemberRole(
        variables.communityId,
        variables.userId,
        variables.role,
      ),
  );
}

export function useRemoveCommunityMember() {
  return useCommunityMutation(
    (variables: { communityId: string; userId: string }) =>
      removeCommunityMember(variables.communityId, variables.userId),
  );
}

export function useTransferCommunityOwner() {
  return useCommunityMutation(
    (variables: { communityId: string; userId: string }) =>
      transferCommunityOwner(variables.communityId, variables.userId),
  );
}

export function useMuteCommunityMember() {
  return useCommunityMutation(
    (variables: {
      communityId: string;
      userId: string;
      durationSeconds: number;
      reason?: string;
    }) =>
      muteCommunityMember(
        variables.communityId,
        variables.userId,
        variables.durationSeconds,
        variables.reason,
      ),
  );
}

export function useUnmuteCommunityMember() {
  return useCommunityMutation(
    (variables: { communityId: string; userId: string }) =>
      unmuteCommunityMember(variables.communityId, variables.userId),
  );
}

export function useBanCommunityMember() {
  return useCommunityMutation(
    (variables: { communityId: string; userId: string; reason?: string }) =>
      banCommunityMember(
        variables.communityId,
        variables.userId,
        variables.reason,
      ),
  );
}

export function useUnbanCommunityMember() {
  return useCommunityMutation(
    (variables: { communityId: string; userId: string }) =>
      unbanCommunityMember(variables.communityId, variables.userId),
  );
}

export function useCreateAnnouncement() {
  return useCommunityMutation(
    (variables: {
      communityId: string;
      input: Parameters<typeof createAnnouncement>[1];
    }) => createAnnouncement(variables.communityId, variables.input),
  );
}

export function useUpdateAnnouncement() {
  return useCommunityMutation(
    (variables: {
      communityId: string;
      announcementId: string;
      patch: Parameters<typeof updateAnnouncement>[2];
    }) =>
      updateAnnouncement(
        variables.communityId,
        variables.announcementId,
        variables.patch,
      ),
  );
}

export function useDeleteAnnouncement() {
  return useCommunityMutation(
    (variables: { communityId: string; announcementId: string }) =>
      deleteAnnouncement(variables.communityId, variables.announcementId),
  );
}

export function usePinCommunityWork() {
  return useCommunityMutation(
    (variables: {
      communityId: string;
      workId: string;
      kind: 'pin' | 'feature';
    }) =>
      pinCommunityWork(variables.communityId, {
        workId: variables.workId,
        kind: variables.kind,
      }),
  );
}

export function useUnpinCommunityWork() {
  return useCommunityMutation(
    (variables: {
      communityId: string;
      workId: string;
      kind: 'pin' | 'feature';
    }) =>
      unpinCommunityWork(
        variables.communityId,
        variables.workId,
        variables.kind,
      ),
  );
}

export function useDiscoverCommunities(limit = 10) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.discover(limit), scope],
    queryFn: () => fetchDiscoverCommunities(limit),
  });
}

export function useCommunityBans(communityId: string, query?: ListQuery) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.bans(communityId, query), scope],
    queryFn: () => fetchCommunityBans(communityId, query),
    enabled: !!communityId,
  });
}

export function useCommunityMemberLeaderboard(
  communityId: string,
  options?: { window?: 'all' | '7d' | '30d'; limit?: number },
) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.memberLeaderboard(communityId, options), scope],
    queryFn: () => fetchCommunityMemberLeaderboard(communityId, options),
    enabled: !!communityId,
  });
}

export function useCommunityWorkLeaderboard(
  communityId: string,
  options?: { window?: 'all' | '7d' | '30d'; limit?: number },
) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...communityKeys.workLeaderboard(communityId, options), scope],
    queryFn: () => fetchCommunityWorkLeaderboard(communityId, options),
    enabled: !!communityId,
  });
}

export function useArchiveCommunity() {
  return useCommunityMutation((communityId: string) =>
    archiveCommunity(communityId),
  );
}

export function useUnarchiveCommunity() {
  return useCommunityMutation((communityId: string) =>
    unarchiveCommunity(communityId),
  );
}
