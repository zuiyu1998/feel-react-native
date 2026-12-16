import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useBackendScope } from './backendScope';

import {
  deleteAccount,
  fetchSession,
  login,
  logout,
  refreshSession,
  register,
  switchUser,
  updateProfile,
} from './services';

export const sessionKeys = {
  all: ['session'] as const,
  me: () => [...sessionKeys.all, 'me'] as const,
};

export function useSession() {
  const scope = useBackendScope();
  return useQuery({
    queryKey: [...sessionKeys.me(), scope],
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

/** 注册新用户（v4.3）：成功后自动登录。 */
export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { phone: string; nickname: string }) => register(input),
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

/** 刷新 token（v4.1）：轮换，旧 token 立即失效。 */
export function useRefreshSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: refreshSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sessionKeys.all });
    },
  });
}

/** 注销当前账号（v4.2）：匿名化资料、失效会话、软删除作品。 */
export function useDeleteAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      queryClient.clear();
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
