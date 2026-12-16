import { useQuery } from '@tanstack/react-query';
import { useBackendScope } from './backendScope';

import { fetchActivityFeed } from './services';

export const activityKeys = {
  all: ['activity'] as const,
  feed: () => [...activityKeys.all, 'feed'] as const,
};

export function useActivityFeed() {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...activityKeys.feed(), scope],
    queryFn: () => fetchActivityFeed(),
  });
}
