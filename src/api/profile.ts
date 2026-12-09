import { useQuery } from '@tanstack/react-query';

import { fetchMyProfile } from '../mock/services';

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
