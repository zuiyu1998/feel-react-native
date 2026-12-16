import { useQuery } from '@tanstack/react-query';
import { useBackendScope } from './backendScope';

import { fetchBadgeDetail } from './services';

export const badgeKeys = {
  all: ['badges'] as const,
  detail: (grantId: string) => [...badgeKeys.all, 'detail', grantId] as const,
};

export function useBadgeDetail(grantId: string) {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...badgeKeys.detail(grantId), scope],
    queryFn: () => fetchBadgeDetail(grantId),
  });
}
