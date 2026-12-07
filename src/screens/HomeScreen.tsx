import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { usePosts } from '../api/posts';
import { PostListItem } from '../components/PostListItem';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { TabScreenProps } from '../navigation/types';
import { useFavoritesStore } from '../state/favoritesStore';
import { useAppTheme } from '../theme/useAppTheme';

export function HomeScreen({ navigation }: TabScreenProps<'Home'>) {
  const theme = useAppTheme();
  const postsQuery = usePosts();
  const favoriteIds = useFavoritesStore(state => state.favoriteIds);
  const toggleFavorite = useFavoritesStore(state => state.toggleFavorite);

  if (postsQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在加载帖子…" />
      </Screen>
    );
  }

  if (postsQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={postsQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => postsQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const posts = postsQuery.data ?? [];

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={posts}
        ItemSeparatorComponent={Separator}
        keyExtractor={post => String(post.id)}
        ListEmptyComponent={
          <StateView
            description="下拉刷新再试一次。"
            icon="file-tray-outline"
            title="暂无内容"
          />
        }
        ListHeaderComponent={
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            下拉刷新 · 点击查看详情 · 星标收藏（{favoriteIds.length}）
          </Text>
        }
        refreshControl={
          <RefreshControl
            colors={[theme.colors.primary]}
            onRefresh={() => {
              postsQuery.refetch();
            }}
            refreshing={postsQuery.isRefetching}
            tintColor={theme.colors.primary}
          />
        }
        renderItem={({ item }) => (
          <PostListItem
            isFavorite={favoriteIds.includes(item.id)}
            onPress={() =>
              navigation.navigate('Details', { id: item.id, title: item.title })
            }
            onToggleFavorite={() => toggleFavorite(item.id)}
            post={item}
          />
        )}
      />
    </Screen>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  hint: {
    fontSize: 12,
    marginBottom: 12,
  },
  separator: {
    height: 10,
  },
});
