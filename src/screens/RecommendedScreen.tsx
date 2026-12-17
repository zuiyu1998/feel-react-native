import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRecommendedArticles } from '../api/articles';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { Icon } from '../components/Icon';
import { CoverImage } from '../components/CoverImage';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import { QuestionsPanel } from './QuestionsPanel';
import type { WorkListItem } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

type FeedTab = 'mixed' | 'video' | 'article' | 'question';

// 暂时屏蔽「视频」入口：保留类型与 VideoFeed，恢复时加回 video 项即可。
const TABS: { label: string; value: FeedTab }[] = [
  { label: '推荐', value: 'mixed' },
  { label: '图文', value: 'article' },
  { label: '问答', value: 'question' },
];

export function RecommendedScreen({
  navigation,
}: TabScreenProps<'Recommended'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const articlesQuery = useRecommendedArticles();
  const [tab, setTab] = useState<FeedTab>('mixed');
  useRefetchOnFocus();

  const works = (articlesQuery.data ?? []).filter(
    item => item.kind === 'article' || item.kind === 'video',
  );
  const openWork = (item: WorkListItem) =>
    navigation.navigate('ArticleDetail', { articleId: item.id });

  return (
    <Screen>
      <View
        style={[
          styles.tabBar,
          {
            paddingTop: insets.top,
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        {TABS.map(item => {
          const active = item.value === tab;

          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              onPress={() => setTab(item.value)}
              style={styles.tabItem}
            >
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: active ? theme.colors.text : theme.colors.textMuted,
                  },
                  active ? styles.tabLabelActive : null,
                ]}
              >
                {item.label}
              </Text>
              <View
                style={[
                  styles.indicator,
                  {
                    backgroundColor: active
                      ? theme.colors.primary
                      : 'transparent',
                  },
                ]}
              />
            </Pressable>
          );
        })}
      </View>

      {tab === 'question' ? (
        <QuestionsPanel
          onAskQuestion={() => navigation.navigate('AskQuestion')}
          onOpenQuestion={item =>
            navigation.navigate('QuestionDetail', { questionId: item.id })
          }
        />
      ) : articlesQuery.isPending ? (
        <StateView loading title="正在挑选推荐作品…" />
      ) : articlesQuery.isError ? (
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={articlesQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => articlesQuery.refetch()}
          title="加载失败"
        />
      ) : tab === 'mixed' ? (
        <MixedFeed onOpen={openWork} works={works} />
      ) : tab === 'video' ? (
        <VideoFeed
          onOpen={openWork}
          works={works.filter(item => item.kind === 'video')}
        />
      ) : (
        <ArticleFeed
          onOpen={openWork}
          works={works.filter(item => item.kind === 'article')}
        />
      )}
    </Screen>
  );
}

function MixedFeed({
  works,
  onOpen,
}: {
  works: WorkListItem[];
  onOpen: (item: WorkListItem) => void;
}) {
  return (
    <FlatList
      columnWrapperStyle={styles.column}
      contentContainerStyle={styles.gridContent}
      data={works}
      keyExtractor={item => item.id}
      ListEmptyComponent={<EmptyFeed title="这里还没有作品" />}
      numColumns={2}
      renderItem={({ item }) => (
        <MixedCard item={item} onPress={() => onOpen(item)} />
      )}
    />
  );
}

function VideoFeed({
  works,
  onOpen,
}: {
  works: WorkListItem[];
  onOpen: (item: WorkListItem) => void;
}) {
  const theme = useAppTheme();

  return (
    <FlatList
      contentContainerStyle={styles.listContent}
      data={works}
      ItemSeparatorComponent={Separator}
      keyExtractor={item => item.id}
      ListEmptyComponent={<EmptyFeed title="还没有视频作品" />}
      renderItem={({ item }) => {
        const { author, stats } = item;

        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpen(item)}
            style={styles.videoCard}
          >
            <CoverImage
              color={item.coverColor}
              style={styles.videoCover}
              uri={item.coverUrl}
            >
              <View style={styles.playCircleLarge}>
                <Icon color="#ffffff" name="play" size={26} />
              </View>
              {item.durationSeconds ? (
                <View style={styles.durationBadge}>
                  <Text style={styles.durationText}>
                    {formatDuration(item.durationSeconds)}
                  </Text>
                </View>
              ) : null}
            </CoverImage>
            <Text
              numberOfLines={2}
              style={[styles.videoTitle, { color: theme.colors.text }]}
            >
              {item.title}
            </Text>
            <View style={styles.authorRow}>
              <View
                style={[styles.avatar, { backgroundColor: author.avatarColor }]}
              >
                <Text style={styles.avatarText}>{author.initial}</Text>
              </View>
              <Text
                style={[styles.authorName, { color: theme.colors.textMuted }]}
              >
                {author.nickname}
              </Text>
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                {stats.uniqueViews} 播放 ·{' '}
                {formatDate(item.publishedAt ?? item.updatedAt)}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

function ArticleFeed({
  works,
  onOpen,
}: {
  works: WorkListItem[];
  onOpen: (item: WorkListItem) => void;
}) {
  const theme = useAppTheme();

  return (
    <FlatList
      contentContainerStyle={styles.listContent}
      data={works}
      ItemSeparatorComponent={Separator}
      keyExtractor={item => item.id}
      ListEmptyComponent={<EmptyFeed title="还没有图文作品" />}
      renderItem={({ item }) => {
        const { author, stats } = item;

        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => onOpen(item)}
            style={[
              styles.articleRow,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <CoverImage
              color={item.coverColor}
              style={styles.articleThumb}
              uri={item.coverUrl}
            >
              {item.coverUrl ? null : (
                <Icon color="#ffffff" name="reader" size={18} />
              )}
            </CoverImage>
            <View style={styles.articleText}>
              <Text
                numberOfLines={2}
                style={[styles.articleTitle, { color: theme.colors.text }]}
              >
                {item.title}
              </Text>
              <Text
                numberOfLines={2}
                style={[
                  styles.articleSnippet,
                  { color: theme.colors.textMuted },
                ]}
              >
                {item.excerpt}
              </Text>
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                {author.nickname} · {stats.uniqueViews} 阅读 ·{' '}
                {formatDate(item.publishedAt ?? item.updatedAt)}
              </Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

function MixedCard({
  item,
  onPress,
}: {
  item: WorkListItem;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const { author, stats } = item;
  const isVideo = item.kind === 'video';

  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.card}>
      <CoverImage
        color={item.coverColor}
        style={styles.cover}
        uri={item.coverUrl}
      >
        <View style={styles.coverBadge}>
          <Icon color="#ffffff" name={isVideo ? 'play' : 'reader'} size={12} />
          <Text style={styles.coverBadgeText}>{isVideo ? '视频' : '图文'}</Text>
        </View>
        {isVideo && item.durationSeconds ? (
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>
              {formatDuration(item.durationSeconds)}
            </Text>
          </View>
        ) : null}
        {isVideo ? (
          <View style={styles.playCircle}>
            <Icon color="#ffffff" name="play" size={22} />
          </View>
        ) : null}
      </CoverImage>
      <Text
        numberOfLines={2}
        style={[styles.workTitle, { color: theme.colors.text }]}
      >
        {item.title}
      </Text>
      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {author.nickname} · {stats.uniqueViews} {isVideo ? '播放' : '阅读'} ·{' '}
        {formatDate(item.publishedAt ?? item.updatedAt)}
      </Text>
    </Pressable>
  );
}

function EmptyFeed({ title }: { title: string }) {
  return (
    <StateView
      description="换个 Tab 看看，或等社区里出现新作品。"
      icon="film-outline"
      title={title}
    />
  );
}

function Separator() {
  return <View style={styles.separator} />;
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
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
  },
  tabItem: {
    paddingHorizontal: 14,
    paddingTop: 12,
    alignItems: 'center',
    gap: 6,
  },
  tabLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  indicator: {
    width: 22,
    height: 3,
    borderRadius: 2,
  },
  gridContent: {
    padding: 12,
    paddingBottom: 32,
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
  playCircleLarge: {
    width: 56,
    height: 56,
    borderRadius: 28,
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
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  separator: {
    height: 14,
  },
  videoCard: {
    gap: 8,
  },
  videoCover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  videoTitle: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 21,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  authorName: {
    fontSize: 12,
    flex: 1,
  },
  articleRow: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  articleThumb: {
    width: 72,
    height: 72,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  articleText: {
    flex: 1,
    gap: 5,
  },
  articleTitle: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  articleSnippet: {
    fontSize: 12,
    lineHeight: 17,
  },
});
