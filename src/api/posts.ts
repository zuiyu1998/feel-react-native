import { useQuery } from '@tanstack/react-query';

import { apiRequest } from './client';

export type Post = {
  id: number;
  userId: number;
  title: string;
  body: string;
};

/**
 * Query Key 统一由工厂函数生成，避免手写字符串导致缓存失效不一致。
 */
export const postKeys = {
  all: ['posts'] as const,
  list: () => [...postKeys.all, 'list'] as const,
  detail: (id: number) => [...postKeys.all, 'detail', id] as const,
};

export function fetchPosts(): Promise<Post[]> {
  return apiRequest<Post[]>('/posts');
}

export function fetchPost(id: number): Promise<Post> {
  return apiRequest<Post>(`/posts/${id}`);
}

export function usePosts() {
  return useQuery({
    queryKey: postKeys.list(),
    queryFn: fetchPosts,
  });
}

export function usePost(id: number) {
  return useQuery({
    queryKey: postKeys.detail(id),
    queryFn: () => fetchPost(id),
  });
}
