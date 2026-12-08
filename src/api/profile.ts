import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchMyProfile, setBadgeHidden } from '../mock/services';

export const profileKeys = {
  all: ['profile'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
};

export function useMyProfile() {
  return useQuery({
    queryKey: profileKeys.me(),
    queryFn: fetchMyProfile,
  });
}

export function useToggleBadgeHidden() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ grantId, hidden }: { grantId: string; hidden: boolean }) =>
      setBadgeHidden(grantId, hidden),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
  });
}
