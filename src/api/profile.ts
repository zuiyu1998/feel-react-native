import { useQuery } from '@tanstack/react-query';
import { useBackendScope } from './backendScope';

import { fetchMyProfile } from './services';

export const profileKeys = {
  all: ['profile'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
};

export function useMyProfile() {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...profileKeys.me(), scope],
    queryFn: fetchMyProfile,
  });
}
