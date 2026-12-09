import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useActivityFeed } from '../api/activity';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { ActivityEvent } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function ActivityScreen({ navigation }: TabScreenProps<'Activity'>) {
  const theme = useAppTheme();
  const feedQuery = useActivityFeed();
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

  const events = feedQuery.data ?? [];

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.content}
        data={events}
        ItemSeparatorComponent={Separator}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <StateView
            description="和某人有反馈或连接后，TA 的新文章与徽章会出现在这里。"
            icon="pulse-outline"
            title="还没有动态"
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              动态
            </Text>
            <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
              只显示已连接或互动过的人：新文章与徽章派发。
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <EventRow
            event={item}
            onPress={() => {
              if (item.kind === 'article' && item.article) {
                navigation.navigate('ArticleDetail', {
                  articleId: item.article.id,
                });
              } else if (item.badge) {
                navigation.navigate('BadgeDetail', {
                  grantId: item.badge.grantId,
                });
              }
            }}
          />
        )}
      />
    </Screen>
  );
}

function EventRow({
  event,
  onPress,
}: {
  event: ActivityEvent;
  onPress: () => void;
}) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.row,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View
        style={[styles.avatar, { backgroundColor: event.user.avatarColor }]}
      >
        <Text style={styles.avatarText}>{event.user.initial}</Text>
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.text, { color: theme.colors.text }]}>
          {event.kind === 'article' && event.article
            ? `${event.user.nickname} 发布了《${event.article.title}》`
            : `${event.user.nickname} 获得了徽章「${event.badge?.name}」`}
        </Text>
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
          {formatDate(event.at)}
          {event.kind === 'badge' ? ` · 影响力 ${event.badge?.influence}` : ''}
        </Text>
      </View>
      <Icon color={theme.colors.textMuted} name="chevron-forward" size={18} />
    </Pressable>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    gap: 8,
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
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
  rowText: {
    flex: 1,
    gap: 4,
  },
  text: {
    fontSize: 13,
    lineHeight: 19,
  },
  meta: {
    fontSize: 11,
  },
  separator: {
    height: 8,
  },
});
