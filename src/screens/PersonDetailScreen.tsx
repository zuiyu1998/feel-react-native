import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeedback, usePersonDetail } from '../api/impressions';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { Badge } from '../mock/types';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function PersonDetailScreen({
  route,
  navigation,
}: RootStackScreenProps<'PersonDetail'>) {
  const { userId } = route.params;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const detailQuery = usePersonDetail(userId);
  const feedback = useFeedback();
  const session = useSession();

  const requireLogin = (action: () => void) => {
    if (session.data?.signedIn) {
      action();
      return;
    }
    Alert.alert('需要登录', '登录后才能给出反馈。', [
      { text: '取消', style: 'cancel' },
      { text: '去登录', onPress: () => navigation.navigate('Login') },
    ]);
  };

  if (detailQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在整理 TA 的作品…" />
      </Screen>
    );
  }

  if (detailQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={detailQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => detailQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const detail = detailQuery.data;
  const connected = detail.connected;

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: detail.user.avatarColor },
            ]}
          >
            <Text style={styles.avatarText}>{detail.user.initial}</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.nickname, { color: theme.colors.text }]}>
              {detail.user.nickname}
            </Text>
            <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
              #{detail.communityName} · 徽章 {detail.totalBadges} 枚
            </Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
          第一印象 · 影响力前 20
        </Text>

        <View style={styles.grid}>
          {detail.badges.map(badge => (
            <BadgeTile
              badge={badge}
              key={badge.grantId}
              onPress={() =>
                navigation.navigate('BadgeDetail', {
                  grantId: badge.grantId,
                })
              }
            />
          ))}
        </View>

        {detail.badges.length === 0 ? (
          <StateView
            description="还没有可以展示的作品，先去看看社区里的其他人。"
            icon="albums-outline"
            title="暂无徽章"
          />
        ) : null}

        <Text style={[styles.aux, { color: theme.colors.textMuted }]}>
          评论 {detail.user.commentCount} 条 · 被回复{' '}
          {detail.user.repliesReceived} 次（辅助信息，不属于第一印象）
        </Text>

        {connected ? (
          <View
            style={[
              styles.connected,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.success,
              },
            ]}
          >
            <Icon
              color={theme.colors.success}
              name="checkmark-circle"
              size={18}
            />
            <Text style={[styles.connectedText, { color: theme.colors.text }]}>
              已连接 · 对话将在下个版本开放
            </Text>
          </View>
        ) : (
          <View style={styles.feedbackRow}>
            <AppButton
              label="有感觉"
              onPress={() =>
                requireLogin(() =>
                  feedback.mutate({ userId: detail.user.id, kind: 'feel' }),
                )
              }
            />
            <AppButton
              label="想认识"
              onPress={() =>
                requireLogin(() =>
                  feedback.mutate({ userId: detail.user.id, kind: 'want' }),
                )
              }
              variant="ghost"
            />
            <AppButton
              label="跳过"
              onPress={() =>
                requireLogin(() =>
                  feedback.mutate({ userId: detail.user.id, kind: 'pass' }),
                )
              }
              variant="ghost"
            />
          </View>
        )}

        {detail.alreadyReacted && !connected ? (
          <Text style={[styles.aux, { color: theme.colors.textMuted }]}>
            你已经给出过正向反馈，等待对方回应。
          </Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function BadgeTile({ badge, onPress }: { badge: Badge; onPress: () => void }) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.tile,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Text
        numberOfLines={2}
        style={[styles.tileName, { color: theme.colors.text }]}
      >
        {badge.name}
      </Text>
      <Text style={[styles.tileInfluence, { color: theme.colors.primary }]}>
        影响力 {badge.influence}
      </Text>
      <Text style={[styles.tileDate, { color: theme.colors.textMuted }]}>
        {formatDate(badge.awardedAt)}
      </Text>
    </Pressable>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  nickname: {
    fontSize: 20,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '31.5%',
    minHeight: 92,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    justifyContent: 'space-between',
  },
  tileName: {
    fontSize: 12,
    fontWeight: '600',
  },
  tileInfluence: {
    fontSize: 12,
    fontWeight: '700',
  },
  tileDate: {
    fontSize: 10,
  },
  aux: {
    fontSize: 11,
    lineHeight: 16,
  },
  feedbackRow: {
    flexDirection: 'row',
    gap: 8,
  },
  connected: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  connectedText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
