import { useFocusEffect } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

/**
 * Tab 页面不会随切换而卸载，后台失效的查询不会自动重取（真机联调时踩过：
 * 改名后「我的」仍显示旧昵称）。页面重新获得焦点时统一刷新一次。
 */
export function useRefetchOnFocus() {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries();
    }, [queryClient]),
  );
}
