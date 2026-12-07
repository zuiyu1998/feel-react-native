import { useFavoritesStore } from '../src/state/favoritesStore';
import { useSettingsStore } from '../src/state/settingsStore';

describe('favoritesStore', () => {
  beforeEach(() => {
    useFavoritesStore.setState({ favoriteIds: [] });
  });

  it('把新收藏放在列表最前面', () => {
    useFavoritesStore.getState().toggleFavorite(1);
    useFavoritesStore.getState().toggleFavorite(2);

    expect(useFavoritesStore.getState().favoriteIds).toEqual([2, 1]);
  });

  it('再次点击同一条会取消收藏', () => {
    useFavoritesStore.getState().toggleFavorite(7);
    useFavoritesStore.getState().toggleFavorite(7);

    expect(useFavoritesStore.getState().favoriteIds).toEqual([]);
  });

  it('可以一键清空', () => {
    useFavoritesStore.getState().toggleFavorite(1);
    useFavoritesStore.getState().toggleFavorite(3);
    useFavoritesStore.getState().clearFavorites();

    expect(useFavoritesStore.getState().favoriteIds).toEqual([]);
  });
});

describe('settingsStore', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetSettings();
  });

  it('默认跟随系统主题并开启通知', () => {
    const state = useSettingsStore.getState();

    expect(state.themeMode).toBe('system');
    expect(state.notificationsEnabled).toBe(true);
  });

  it('修改主题模式', () => {
    useSettingsStore.getState().setThemeMode('dark');

    expect(useSettingsStore.getState().themeMode).toBe('dark');
  });
});
