import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useQuestions } from '../api/questions';
import { AppButton } from '../components/AppButton';
import { Icon } from '../components/Icon';
import { StateView } from '../components/StateView';
import type { WorkListItem } from '../mock/types';
import { useAppTheme } from '../theme/useAppTheme';

type Sort = 'new' | 'hot';

const SORTS: { label: string; value: Sort }[] = [
  { label: '最新', value: 'new' },
  { label: '热门', value: 'hot' },
];

/** 推荐页顶部「问答」内容分类：问题列表（最新 / 热门）。 */
export function QuestionsPanel({
  onOpenQuestion,
  onAskQuestion,
}: {
  onOpenQuestion: (item: WorkListItem) => void;
  onAskQuestion: () => void;
}) {
  const theme = useAppTheme();
  const query = useQuestions();
  const [sort, setSort] = useState<Sort>('new');

  if (query.isPending) {
    return <StateView loading title="正在加载问答…" />;
  }

  if (query.isError) {
    return (
      <StateView
        actionLabel="重试"
        description={query.error.message}
        icon="cloud-offline-outline"
        onAction={() => query.refetch()}
        title="加载失败"
      />
    );
  }

  const list = [...(query.data ?? [])].sort((a, b) => {
    if (sort === 'new') {
      return (b.publishedAt ?? b.updatedAt).localeCompare(
        a.publishedAt ?? a.updatedAt,
      );
    }
    return (
      b.stats.uniqueViews +
      b.stats.likes * 2 -
      (a.stats.uniqueViews + a.stats.likes * 2)
    );
  });

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={list}
      keyExtractor={item => item.id}
      ListEmptyComponent={
        <StateView
          actionLabel="提问"
          description="还没有问题，成为第一个提问的人吧。"
          icon="help-circle-outline"
          onAction={onAskQuestion}
          title="还没有问题"
        />
      }
      ListHeaderComponent={
        <View style={styles.toolbar}>
          <View style={styles.filters}>
            {SORTS.map(item => {
              const active = item.value === sort;

              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="button"
                  onPress={() => setSort(item.value)}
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
          <AppButton
            icon="create-outline"
            label="提问"
            onPress={onAskQuestion}
          />
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => onOpenQuestion(item)}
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
              style={[
                styles.kindChip,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Icon
                color={theme.colors.primary}
                name="help-circle-outline"
                size={13}
              />
              <Text style={[styles.kindText, { color: theme.colors.primary }]}>
                提问
              </Text>
            </View>
            <Text style={[styles.time, { color: theme.colors.textMuted }]}>
              {formatDate(item.publishedAt ?? item.updatedAt)}
            </Text>
          </View>
          <Text
            numberOfLines={2}
            style={[styles.title, { color: theme.colors.text }]}
          >
            {item.title}
          </Text>
          <Text
            numberOfLines={2}
            style={[styles.excerpt, { color: theme.colors.textMuted }]}
          >
            {item.excerpt}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.authorRow}>
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: item.author.avatarColor },
                ]}
              >
                <Text style={styles.avatarText}>{item.author.initial}</Text>
              </View>
              <Text
                style={[styles.authorName, { color: theme.colors.textMuted }]}
              >
                {item.author.nickname}
              </Text>
            </View>
            <Text style={[styles.stats, { color: theme.colors.textMuted }]}>
              {item.stats.uniqueViews} 阅读 · {item.stats.likes} 点赞
            </Text>
          </View>
        </Pressable>
      )}
      showsVerticalScrollIndicator={false}
    />
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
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
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kindChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  kindText: {
    fontSize: 11,
    fontWeight: '600',
  },
  time: {
    fontSize: 11,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  excerpt: {
    fontSize: 12,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  authorName: {
    fontSize: 11,
  },
  stats: {
    fontSize: 11,
  },
});
