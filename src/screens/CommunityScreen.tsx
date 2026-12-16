import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useDiscoverCommunities,
  useJoinCommunity,
  useMyCommunities,
} from '../api/communities';
import { useSession } from '../api/session';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { AppButton } from '../components/AppButton';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { Community, MyCommunity } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';
import { roleLabel } from './CommunityView';

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
}

/**
 * 社区 Tab：已加入的社区入口 + 其他社区的介绍与推荐（发现页）。
 * 点击已加入社区 / 其他社区卡片进入社区详情（CommunityDetail）。
 */
export function CommunityScreen({ navigation }: TabScreenProps<'Community'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const signedIn = !!session.data?.signedIn;
  const myQuery = useMyCommunities(signedIn);
  const discoverQuery = useDiscoverCommunities(10);
  const join = useJoinCommunity();
  useRefetchOnFocus();

  if (
    session.isPending ||
    discoverQuery.isPending ||
    (signedIn && myQuery.isPending)
  ) {
    return (
      <Screen>
        <StateView loading title="正在加载社区…" />
      </Screen>
    );
  }

  if (discoverQuery.isError || (signedIn && myQuery.isError)) {
    const message =
      discoverQuery.error?.message ?? myQuery.error?.message ?? '请稍后重试';
    return (
      <Screen>
        <StateView
          actionLabel="重试"
          description={message}
          icon="cloud-offline-outline"
          onAction={() => {
            discoverQuery.refetch();
            if (signedIn) {
              myQuery.refetch();
            }
          }}
          title="社区加载失败"
        />
      </Screen>
    );
  }

  const myCommunities = signedIn ? myQuery.data ?? [] : [];
  const joinedIds = new Set(myCommunities.map(item => item.community.id));
  const others = (discoverQuery.data ?? [])
    .map(item => item)
    .filter(
      item => !joinedIds.has(item.community.id) && !item.community.joined,
    );

  const openCommunity = (communityId: string) =>
    navigation.navigate('CommunityDetail', { communityId });

  const handleJoin = (community: Community) => {
    if (!signedIn) {
      Alert.alert('登录后才能加入社区', '请先登录。', [
        { text: '取消', style: 'cancel' },
        { text: '去登录', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    join.mutate(community.id, {
      onError: error => Alert.alert('加入失败', error.message),
    });
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View style={styles.topText}>
            <Text style={[styles.pageHint, { color: theme.colors.textMuted }]}>
              管理已加入的社区，查看其他社区介绍与排行榜。
            </Text>
          </View>
          <AppButton
            icon="create-outline"
            label="创建"
            onPress={() => navigation.navigate('CreateCommunity')}
            variant="ghost"
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            已加入的社区
            {signedIn ? `（${myCommunities.length}）` : ''}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Communities')}
          >
            <Text style={[styles.link, { color: theme.colors.primary }]}>
              全部社区 ›
            </Text>
          </Pressable>
        </View>

        {!signedIn ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
              还没有登录
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.colors.textMuted }]}>
              登录后可以加入社区、发作品与参与讨论。
            </Text>
            <AppButton
              label="去登录"
              onPress={() => navigation.navigate('Login')}
              variant="ghost"
            />
          </View>
        ) : myCommunities.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
              还没有加入社区
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.colors.textMuted }]}>
              先从下方「其他社区」里挑一个加入，或者自己创建一个。
            </Text>
          </View>
        ) : (
          myCommunities.map(item => (
            <JoinedCommunityCard
              key={item.community.id}
              item={item}
              onPress={() => openCommunity(item.community.id)}
            />
          ))
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            其他社区
          </Text>
          <Text style={[styles.sectionHint, { color: theme.colors.textMuted }]}>
            未加入的社区介绍
          </Text>
        </View>

        {others.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
              暂时没有其他社区
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.colors.textMuted }]}>
              成为第一个创建新社区的人吧。
            </Text>
            <AppButton
              label="创建社区"
              onPress={() => navigation.navigate('CreateCommunity')}
              variant="ghost"
            />
          </View>
        ) : (
          others.map(item => (
            <OtherCommunityCard
              key={item.community.id}
              recommendation={item}
              joining={join.isPending}
              onJoin={() => handleJoin(item.community)}
              onView={() => openCommunity(item.community.id)}
            />
          ))
        )}

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            排行榜
          </Text>
          <Text style={[styles.sectionHint, { color: theme.colors.textMuted }]}>
            社区热度榜
          </Text>
        </View>

        {(discoverQuery.data ?? []).length === 0 ? (
          <Text style={[styles.sectionHint, { color: theme.colors.textMuted }]}>
            暂无排行榜数据。
          </Text>
        ) : (
          <View
            style={[
              styles.rankCard,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            {(discoverQuery.data ?? []).map((item, index) => {
              const rank = index + 1;
              const rankColor =
                rank === 1
                  ? '#F59E0B'
                  : rank === 2
                  ? '#94A3B8'
                  : rank === 3
                  ? '#B45309'
                  : null;
              return (
                <Pressable
                  accessibilityRole="button"
                  key={item.community.id}
                  onPress={() => openCommunity(item.community.id)}
                  style={[
                    styles.rankRow,
                    index > 0
                      ? [
                          styles.rankDivider,
                          { borderTopColor: theme.colors.border },
                        ]
                      : null,
                  ]}
                >
                  <View
                    style={[
                      styles.rankBadge,
                      {
                        backgroundColor: rankColor ?? theme.colors.background,
                        borderColor: rankColor ?? theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.rankText,
                        {
                          color: rankColor ? '#ffffff' : theme.colors.textMuted,
                        },
                      ]}
                    >
                      {rank}
                    </Text>
                  </View>
                  <CommunityAvatar
                    color={item.community.avatarColor}
                    name={item.community.name}
                    size={32}
                  />
                  <View style={styles.rankTextWrap}>
                    <Text
                      numberOfLines={1}
                      style={[styles.rankName, { color: theme.colors.text }]}
                    >
                      {item.community.name}
                      {item.community.joined ? ' · 已加入' : ''}
                    </Text>
                    <Text
                      style={[
                        styles.rankMeta,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      {item.community.memberCount} 成员 ·{' '}
                      {item.community.workCount} 作品
                    </Text>
                  </View>
                  <Text
                    style={[styles.rankScore, { color: theme.colors.primary }]}
                  >
                    热度 {item.score}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function CommunityAvatar({
  color,
  name,
  size,
}: {
  color: string;
  name: string;
  size: number;
}) {
  return (
    <View
      style={[
        styles.avatar,
        {
          backgroundColor: color,
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
    >
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>
        {name.slice(0, 1)}
      </Text>
    </View>
  );
}

function JoinedCommunityCard({
  item,
  onPress,
}: {
  item: MyCommunity;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const { community } = item;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.primary,
        },
      ]}
    >
      <View style={styles.cardTop}>
        <CommunityAvatar
          color={community.avatarColor}
          name={community.name}
          size={46}
        />
        <View style={styles.cardText}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: theme.colors.text }]}>
              {community.name}
            </Text>
            <View
              style={[
                styles.roleBadge,
                { backgroundColor: theme.colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.roleBadgeText,
                  { color: theme.colors.primaryContrast },
                ]}
              >
                {roleLabel(item.role)}
              </Text>
            </View>
            {community.status === 'archived' ? (
              <Text style={[styles.archived, { color: theme.colors.warning }]}>
                已归档
              </Text>
            ) : null}
          </View>
          <Text
            numberOfLines={2}
            style={[styles.desc, { color: theme.colors.textMuted }]}
          >
            {community.description || '这个社区还没有简介'}
          </Text>
        </View>
      </View>

      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {community.memberCount} 位成员 · {community.workCount} 篇作品 ·{' '}
        {formatDate(item.joinedAt)} 加入
      </Text>

      {community.latestAnnouncement ? (
        <View style={styles.noticeRow}>
          <Icon
            color={theme.colors.primary}
            name="megaphone-outline"
            size={13}
          />
          <Text
            numberOfLines={1}
            style={[styles.noticeText, { color: theme.colors.text }]}
          >
            {community.latestAnnouncement.title}
          </Text>
        </View>
      ) : null}

      <Text style={[styles.enterText, { color: theme.colors.primary }]}>
        进入社区 ›
      </Text>
    </Pressable>
  );
}

function OtherCommunityCard({
  recommendation,
  joining,
  onJoin,
  onView,
}: {
  recommendation: {
    community: Community;
    score: number;
    recentMembers7d: number;
    recentWorks7d: number;
  };
  joining: boolean;
  onJoin: () => void;
  onView: () => void;
}) {
  const theme = useAppTheme();
  const { community, score, recentMembers7d, recentWorks7d } = recommendation;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        onPress={onView}
        style={styles.cardTop}
      >
        <CommunityAvatar
          color={community.avatarColor}
          name={community.name}
          size={42}
        />
        <View style={styles.cardText}>
          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: theme.colors.text }]}>
              {community.name}
            </Text>
            <Text style={[styles.score, { color: theme.colors.textMuted }]}>
              热度 {score}
            </Text>
          </View>
          <Text
            numberOfLines={2}
            style={[styles.desc, { color: theme.colors.textMuted }]}
          >
            {community.description || '这个社区还没有简介'}
          </Text>
        </View>
      </Pressable>

      {community.rules ? (
        <Text
          numberOfLines={1}
          style={[styles.rules, { color: theme.colors.textMuted }]}
        >
          规则：{community.rules}
        </Text>
      ) : null}

      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {community.memberCount} 位成员 · {community.workCount} 篇作品 · 7 日新增
        成员 {recentMembers7d} / 作品 {recentWorks7d}
      </Text>

      <View style={styles.actions}>
        <View style={styles.actionWrap}>
          <AppButton label="查看介绍" onPress={onView} variant="ghost" />
        </View>
        <View style={styles.actionWrap}>
          <AppButton
            disabled={joining}
            label={joining ? '加入中…' : '加入社区'}
            onPress={onJoin}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topText: {
    flex: 1,
  },
  pageHint: {
    fontSize: 12,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  sectionHint: {
    fontSize: 11,
  },
  link: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyDesc: {
    fontSize: 12,
    lineHeight: 18,
  },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rankBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 12,
    fontWeight: '800',
  },
  rankCard: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  rankDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rankTextWrap: {
    flex: 1,
    gap: 2,
  },
  rankName: {
    fontSize: 14,
    fontWeight: '700',
  },
  rankMeta: {
    fontSize: 11,
  },
  rankScore: {
    fontSize: 12,
    fontWeight: '700',
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontWeight: '800',
  },
  cardText: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
  },
  roleBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  archived: {
    fontSize: 10,
    fontWeight: '700',
  },
  score: {
    fontSize: 11,
  },
  desc: {
    fontSize: 12,
    lineHeight: 18,
  },
  rules: {
    fontSize: 11,
  },
  meta: {
    fontSize: 11,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  enterText: {
    alignSelf: 'flex-end',
    fontSize: 12,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionWrap: {
    flex: 1,
  },
});
