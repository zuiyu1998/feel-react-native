import { useQuery } from '@tanstack/react-query';

import { fetchActivityFeed } from '../mock/services';

export const activityKeys = {
  all: ['activity'] as const,
  feed: () => [...activityKeys.all, 'feed'] as const,
};

export function useActivityFeed() {
  return useQuery({
    queryKey: activityKeys.feed(),
    queryFn: () => fetchActivityFeed(),
  });
}
