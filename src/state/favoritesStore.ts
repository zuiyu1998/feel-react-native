import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type FavoritesState = {
  favoriteIds: number[];
  toggleFavorite: (id: number) => void;
  clearFavorites: () => void;
};

/**
 * 收藏列表（持久化到 AsyncStorage）。
 * 这是典型的「客户端状态」：只属于当前设备，不需要经过网络请求缓存。
 */
export const useFavoritesStore = create<FavoritesState>()(
  persist(
    set => ({
      favoriteIds: [],
      toggleFavorite: id =>
        set(state => ({
          favoriteIds: state.favoriteIds.includes(id)
            ? state.favoriteIds.filter(favoriteId => favoriteId !== id)
            : [id, ...state.favoriteIds],
        })),
      clearFavorites: () => set({ favoriteIds: [] }),
    }),
    {
      name: 'feel/favorites',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: state => ({ favoriteIds: state.favoriteIds }),
    },
  ),
);

/** 单条数据是否已收藏（只订阅布尔值，避免整列表重渲染）。 */
export function useIsFavorite(id: number): boolean {
  return useFavoritesStore(state => state.favoriteIds.includes(id));
}
