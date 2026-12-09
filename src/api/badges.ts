import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { fetchBadgeDetail, setBadgeHidden } from '../mock/services';
import { profileKeys } from './profile';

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

/** 在徽章详情页隐藏 / 取消隐藏自己的徽章。 */
export function useToggleBadgeHiddenFromDetail(grantId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (hidden: boolean) => setBadgeHidden(grantId, hidden),
    onSuccess: () => {
      // 徽章详情与「我的」徽章墙需要同时刷新
      queryClient.invalidateQueries({ queryKey: badgeKeys.all });
      queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
  });
}
