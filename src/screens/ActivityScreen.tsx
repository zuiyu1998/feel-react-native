import { useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import { useActivityFeed } from '../api/activity';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { CoverImage } from '../components/CoverImage';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { ActivityEvent } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

type Filter = 'all' | 'article' | 'badge';

const FILTERS: { label: string; value: Filter }[] = [
  { label: '全部', value: 'all' },
  { label: '作品', value: 'article' },
  { label: '徽章', value: 'badge' },
];

export function ActivityScreen({ navigation }: TabScreenProps<'Activity'>) {
  const theme = useAppTheme();
  const feedQuery = useActivityFeed();
  const [filter, setFilter] = useState<Filter>('all');
  useRefetchOnFocus();

  if (feedQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在汇总动态…" />
      </Screen>
    );
  }

  if (feedQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={feedQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => feedQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const events = (feedQuery.data ?? []).filter(
    event => filter === 'all' || event.kind === filter,
  );
  const sections = groupByDate(events);

  const openEvent = (event: ActivityEvent) => {
    if (event.kind === 'article' && event.article) {
      navigation.navigate('ArticleDetail', { articleId: event.article.id });
    } else if (event.badge) {
      navigation.navigate('BadgeDetail', { grantId: event.badge.grantId });
    }
  };

  return (
    <Screen>
      <SectionList
        contentContainerStyle={styles.content}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <StateView
            description="和某人有反馈或连接后，TA 的新作品与徽章会出现在这里。"
            icon="pulse-outline"
            title="还没有动态"
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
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
              只显示已连接或互动过的人：新作品与徽章派发。
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <EventCard event={item} onPress={() => openEvent(item)} />
        )}
        renderSectionHeader={({ section }) => (
          <Text
            style={[styles.sectionHeader, { color: theme.colors.textMuted }]}
          >
            {section.title}
          </Text>
        )}
        sections={sections}
        stickySectionHeadersEnabled={false}
      />
    </Screen>
  );
}

function EventCard({
  event,
  onPress,
}: {
  event: ActivityEvent;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const isArticle = event.kind === 'article' && event.article;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.cardHeader}>
        <View
          style={[styles.avatar, { backgroundColor: event.user.avatarColor }]}
        >
          <Text style={styles.avatarText}>{event.user.initial}</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.name, { color: theme.colors.text }]}>
            {event.user.nickname}
          </Text>
          <Text style={[styles.action, { color: theme.colors.textMuted }]}>
            {isArticle ? '发布了作品' : '获得了徽章'} · {formatTime(event.at)}
          </Text>
        </View>
        <Icon color={theme.colors.textMuted} name="chevron-forward" size={16} />
      </View>

      {isArticle && event.article ? (
        <View style={styles.articleRow}>
          <CoverImage
            color={event.article.coverColor}
            style={styles.cover}
            uri={event.article.coverUrl}
          >
            <View style={styles.kindBadge}>
              <Icon
                color="#ffffff"
                name={event.article.kind === 'video' ? 'play' : 'reader'}
                size={10}
              />
              <Text style={styles.kindBadgeText}>
                {event.article.kind === 'video' ? '视频' : '图文'}
              </Text>
            </View>
          </CoverImage>
          <View style={styles.articleText}>
            <Text
              numberOfLines={2}
              style={[styles.articleTitle, { color: theme.colors.text }]}
            >
              {event.article.title}
            </Text>
            <Text
              numberOfLines={2}
              style={[styles.excerpt, { color: theme.colors.textMuted }]}
            >
              {event.article.excerpt}
            </Text>
            <Text style={[styles.stats, { color: theme.colors.textMuted }]}>
              {event.article.uniqueViews}{' '}
              {event.article.kind === 'video' ? '播放' : '阅读'} ·{' '}
              {event.article.savedBy} 收藏 · {event.article.likes} 点赞
            </Text>
          </View>
        </View>
      ) : null}

      {!isArticle && event.badge ? (
        <View
          style={[
            styles.badgeBox,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.badgeHeader}>
            <Icon color={theme.colors.primary} name="ribbon" size={16} />
            <Text style={[styles.badgeName, { color: theme.colors.text }]}>
              {event.badge.name}
            </Text>
            <Text style={[styles.influence, { color: theme.colors.primary }]}>
              影响力 {event.badge.influence}
            </Text>
          </View>
          <Text style={[styles.badgeDesc, { color: theme.colors.textMuted }]}>
            {event.badge.description}
          </Text>
          {event.badge.articleTitle ? (
            <Text
              numberOfLines={1}
              style={[styles.evidence, { color: theme.colors.textMuted }]}
            >
              证据作品：{event.badge.articleTitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

function groupByDate(events: ActivityEvent[]) {
  const groups = new Map<string, ActivityEvent[]>();

  for (const event of events) {
    const key = dateKey(event.at);
    const list = groups.get(key) ?? [];
    list.push(event);
    groups.set(key, list);
  }

  return Array.from(groups.entries()).map(([key, data]) => ({
    title: dateLabel(key),
    data,
  }));
}

function dateKey(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function dateLabel(key: string): string {
  const now = new Date();
  const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const yesterday = new Date(now.getTime() - 86400000);
  const yesterdayKey = `${yesterday.getFullYear()}-${
    yesterday.getMonth() + 1
  }-${yesterday.getDate()}`;

  if (key === today) {
    return '今天';
  }
  if (key === yesterdayKey) {
    return '昨天';
  }

  const [year, month, day] = key.split('-');
  return `${year} 年 ${month} 月 ${day} 日`;
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    gap: 10,
    marginBottom: 8,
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
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 8,
  },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  action: {
    fontSize: 11,
  },
  articleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cover: {
    width: 112,
    height: 64,
    borderRadius: 8,
  },
  kindBadge: {
    position: 'absolute',
    left: 4,
    top: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  kindBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '600',
  },
  articleText: {
    flex: 1,
    gap: 4,
  },
  articleTitle: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 19,
  },
  excerpt: {
    fontSize: 12,
    lineHeight: 17,
  },
  stats: {
    fontSize: 11,
  },
  badgeBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  badgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgeName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  influence: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgeDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  evidence: {
    fontSize: 11,
  },
});
