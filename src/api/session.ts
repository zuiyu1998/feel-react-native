import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchSession,
  login,
  logout,
  switchUser,
  updateProfile,
} from '../mock/services';

export const sessionKeys = {
  all: ['session'] as const,
  me: () => [...sessionKeys.all, 'me'] as const,
};

export function useSession() {
  return useQuery({
    queryKey: sessionKeys.me(),
    queryFn: fetchSession,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (phone: string) => login(phone),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

/** 开发面板 / 演示：切换当前登录用户。 */
export function useSwitchUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (userId: string) => switchUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}

/** 资料编辑：昵称 + 头像颜色（昵称 30 天限改一次）。 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { nickname: string; avatarColor: string }) =>
      updateProfile(input),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}
