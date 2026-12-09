import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useRecommendedArticles } from '../api/articles';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { CommunityArticle, ContentKind } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

type Filter = 'all' | ContentKind;

const FILTERS: { label: string; value: Filter }[] = [
  { label: '全部', value: 'all' },
  { label: '视频', value: 'video' },
  { label: '图文', value: 'article' },
];

export function RecommendedScreen({
  navigation,
}: TabScreenProps<'Recommended'>) {
  const theme = useAppTheme();
  const articlesQuery = useRecommendedArticles();
  const [filter, setFilter] = useState<Filter>('all');
  useRefetchOnFocus();

  if (articlesQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在挑选推荐作品…" />
      </Screen>
    );
  }

  if (articlesQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={articlesQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => articlesQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const works = (articlesQuery.data ?? []).filter(
    item => filter === 'all' || item.article.kind === filter,
  );

  return (
    <Screen>
      <FlatList
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.content}
        data={works}
        keyExtractor={item => item.article.id}
        ListEmptyComponent={
          <StateView
            description="换个类型看看，或等社区里出现新作品。"
            icon="film-outline"
            title="这里还没有作品"
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              推荐
            </Text>
            <View style={styles.filters}>
              {FILTERS.map(item => {
                const active = item.value === filter;

                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="button"
                    onPress={() => setFilter(item.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? theme.colors.primary
                          : theme.colors.card,
                        borderColor: active
                          ? theme.colors.primary
                          : theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: active
                            ? theme.colors.primaryContrast
                            : theme.colors.textMuted,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
              按热度排序：去重播放/阅读 + 收藏
              ×5；点作品看详情，再点作者进入第一印象。
            </Text>
          </View>
        }
        numColumns={2}
        renderItem={({ item }) => (
          <WorkCard
            item={item}
            onPress={() =>
              navigation.navigate('ArticleDetail', {
                articleId: item.article.id,
              })
            }
          />
        )}
      />
    </Screen>
  );
}

function WorkCard({
  item,
  onPress,
}: {
  item: CommunityArticle;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const { article, author, stats } = item;
  const isVideo = article.kind === 'video';

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.card}>
      <View style={[styles.cover, { backgroundColor: article.coverColor }]}>
        <View style={styles.coverBadge}>
          <Icon color="#ffffff" name={isVideo ? 'play' : 'reader'} size={12} />
          <Text style={styles.coverBadgeText}>{isVideo ? '视频' : '图文'}</Text>
        </View>
        {isVideo && article.durationSeconds ? (
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>
              {formatDuration(article.durationSeconds)}
            </Text>
          </View>
        ) : null}
        {isVideo ? (
          <View style={styles.playCircle}>
            <Icon color="#ffffff" name="play" size={22} />
          </View>
        ) : null}
      </View>
      <Text
        numberOfLines={2}
        style={[styles.workTitle, { color: theme.colors.text }]}
      >
        {article.title}
      </Text>
      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {author.nickname} · {stats.uniqueViews} {isVideo ? '播放' : '阅读'} ·{' '}
        {formatDate(article.publishedAt ?? article.updatedAt)}
      </Text>
    </Pressable>
  );
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

const styles = StyleSheet.create({
  content: {
    padding: 12,
    paddingBottom: 32,
  },
  header: {
    gap: 10,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
  column: {
    gap: 12,
  },
  card: {
    flex: 1,
    gap: 6,
    marginBottom: 14,
  },
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  coverBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  durationBadge: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  durationText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  playCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  workTitle: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  meta: {
    fontSize: 11,
  },
});
