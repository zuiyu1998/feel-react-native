import { useQuery } from '@tanstack/react-query';

import { fetchBadgeDetail } from '../mock/services';

export const badgeKeys = {
  all: ['badges'] as const,
  detail: (grantId: string) => [...badgeKeys.all, 'detail', grantId] as const,
};

export function useBadgeDetail(grantId: string) {
  return useQuery({
    queryKey: badgeKeys.detail(grantId),
    queryFn: () => fetchBadgeDetail(grantId),
  });
}
