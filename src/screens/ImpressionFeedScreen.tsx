import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useFeedback, useTodayImpressions } from '../api/impressions';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { ImpressionSummary } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function ImpressionFeedScreen({ navigation }: TabScreenProps<'Feed'>) {
  const theme = useAppTheme();
  const feedQuery = useTodayImpressions();
  const feedback = useFeedback();

  if (feedQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在挑选今天的 9 个人…" />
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

  const impressions = feedQuery.data ?? [];

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={impressions}
        ItemSeparatorComponent={Separator}
        keyExtractor={item => item.user.id}
        ListEmptyComponent={
          <StateView
            description="今天的印象都看完了，明天再来。"
            icon="file-tray-outline"
            title="暂无新的印象"
          />
        }
        ListHeaderComponent={
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            今日 9 张 · 只看作品留下的痕迹，不看粉丝数
          </Text>
        }
        renderItem={({ item }) => (
          <ImpressionCard
            impression={item}
            onOpen={() =>
              navigation.navigate('PersonDetail', { userId: item.user.id })
            }
            onSkip={() =>
              feedback.mutate({ userId: item.user.id, kind: 'pass' })
            }
          />
        )}
      />
    </Screen>
  );
}

function ImpressionCard({
  impression,
  onOpen,
  onSkip,
}: {
  impression: ImpressionSummary;
  onOpen: () => void;
  onSkip: () => void;
}) {
  const theme = useAppTheme();
  const { user, previewBadges, totalBadges } = impression;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={[styles.avatar, { backgroundColor: user.avatarColor }]}>
          <Text style={styles.avatarText}>{user.initial}</Text>
        </View>
        <View style={styles.cardTitle}>
          <Text style={[styles.nickname, { color: theme.colors.text }]}>
            {user.nickname}
          </Text>
          <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
            #{'跑步'} · 活跃于 {formatActive(impression.lastActiveAt)} · 徽章{' '}
            {totalBadges} 枚
          </Text>
        </View>
      </View>

      <View style={styles.badgeRow}>
        {previewBadges.map(badge => (
          <View
            key={badge.grantId}
            style={[styles.badgeChip, { borderColor: theme.colors.primary }]}
          >
            <Text style={[styles.badgeName, { color: theme.colors.text }]}>
              {badge.name}
            </Text>
            <Text
              style={[styles.badgeInfluence, { color: theme.colors.primary }]}
            >
              影响力 {badge.influence}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.cardFooter}>
        <Text style={[styles.cta, { color: theme.colors.primary }]}>
          查看第一印象
        </Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={event => {
            event.stopPropagation();
            onSkip();
          }}
          style={styles.skipButton}
        >
          <Text style={[styles.skipText, { color: theme.colors.textMuted }]}>
            跳过
          </Text>
          <Icon color={theme.colors.textMuted} name="close-outline" size={14} />
        </Pressable>
      </View>
    </Pressable>
  );
}

function formatActive(iso: string): string {
  const minutes = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
  if (minutes < 60) {
    return `${minutes} 分钟前`;
  }
  const hours = Math.round(minutes / 60);
  return hours < 24 ? `${hours} 小时前` : `${Math.round(hours / 24)} 天前`;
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
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  cardTitle: {
    flex: 1,
    gap: 4,
  },
  nickname: {
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badgeChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 2,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: '600',
  },
  badgeInfluence: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cta: {
    fontSize: 13,
    fontWeight: '600',
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  skipText: {
    fontSize: 13,
  },
  separator: {
    height: 10,
  },
});
