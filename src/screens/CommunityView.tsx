import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import {
  useCommunity,
  useCommunityMemberLeaderboard,
  useCommunityMembersOf,
  useCommunityStats,
  useCommunityWorkLeaderboard,
  useCommunityWorks,
  useJoinCommunity,
  useLeaveCommunity,
} from '../api/communities';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { CoverImage } from '../components/CoverImage';
import { Icon } from '../components/Icon';
import { StateView } from '../components/StateView';
import type { CommunityRole, ContentKind } from '../mock/types';
import type { RootStackParamList } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

type Feed = 'featured' | 'pinned' | 'latest';

const FEEDS: { label: string; value: Feed }[] = [
  { label: '精选', value: 'featured' },
  { label: '置顶', value: 'pinned' },
  { label: '最新', value: 'latest' },
];

const BOARD_TABS = [
  { label: '成员贡献榜', value: 'members' as const },
  { label: '作品热度榜', value: 'works' as const },
];

const WINDOWS = [
  { label: '全部', value: 'all' as const },
  { label: '7 日', value: '7d' as const },
  { label: '30 日', value: '30d' as const },
];

const ROLE_LABELS: Record<CommunityRole, string> = {
  owner: '创建者',
  admin: '管理员',
  moderator: '版主',
  member: '成员',
};

export function roleLabel(role: CommunityRole | null | undefined): string {
  return role ? ROLE_LABELS[role] : '游客';
}

export function kindLabel(kind: ContentKind): string {
  if (kind === 'video') {
    return '视频';
  }
  if (kind === 'question') {
    return '提问';
  }
  if (kind === 'answer') {
    return '回答';
  }
  return '图文';
}

export function formatDate(iso: string | null): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

/** 社区首页主体：资料、公告、精选/置顶/最新作品、成员预览。 */
export function CommunityView({ communityId }: { communityId: string }) {
  const theme = useAppTheme();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const session = useSession();
  const communityQuery = useCommunity(communityId);
  const statsQuery = useCommunityStats(communityId);
  const membersQuery = useCommunityMembersOf(communityId, { limit: 8 });
  const [feed, setFeed] = useState<Feed>('latest');
  const [board, setBoard] = useState<'members' | 'works'>('members');
  const [timeWindow, setTimeWindow] = useState<'all' | '7d' | '30d'>('all');
  const feedKey: 'featured' | 'pinned' | 'latest' = feed;
  const worksQuery = useCommunityWorks(communityId, {
    feed: feedKey,
    limit: 12,
  });
  const memberBoardQuery = useCommunityMemberLeaderboard(communityId, {
    window: timeWindow,
    limit: 5,
  });
  const workBoardQuery = useCommunityWorkLeaderboard(communityId, {
    window: timeWindow,
    limit: 5,
  });
  const join = useJoinCommunity();
  const leave = useLeaveCommunity();

  if (communityQuery.isPending) {
    return <StateView loading title="正在加载社区…" />;
  }
  if (communityQuery.isError) {
    return (
      <StateView
        actionLabel="重试"
        description={communityQuery.error.message}
        icon="cloud-offline-outline"
        onAction={() => communityQuery.refetch()}
        title="社区加载失败"
      />
    );
  }

  const community = communityQuery.data;
  const stats = statsQuery.data;
  const members = membersQuery.data ?? [];
  const works = (worksQuery.data ?? []).filter(item => item.kind !== 'answer');
  const signedIn = !!session.data?.signedIn;
  const currentUser = session.data?.user ?? null;
  const canManage =
    signedIn &&
    (currentUser?.role === 'operator' ||
      community.myRole === 'owner' ||
      community.myRole === 'admin' ||
      community.myRole === 'moderator');

  const requireLogin = () => {
    Alert.alert('登录后才能操作', '请先登录后再加入或退出社区。', [
      { text: '取消', style: 'cancel' },
      { text: '去登录', onPress: () => navigation.navigate('Login') },
    ]);
  };

  const toggleJoin = () => {
    if (!signedIn) {
      requireLogin();
      return;
    }
    if (community.joined) {
      leave.mutate(communityId, {
        onError: error => Alert.alert('退出失败', error.message),
      });
    } else {
      join.mutate(communityId, {
        onError: error => Alert.alert('加入失败', error.message),
      });
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.hero,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <View style={styles.heroTop}>
          <View
            style={[styles.avatar, { backgroundColor: community.avatarColor }]}
          >
            <Text style={styles.avatarText}>{community.name.slice(0, 1)}</Text>
          </View>
          <View style={styles.heroText}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: theme.colors.text }]}>
                {community.name}
              </Text>
              <View
                style={[
                  styles.roleBadge,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.roleBadgeText,
                    { color: theme.colors.primary },
                  ]}
                >
                  {roleLabel(community.myRole)}
                </Text>
              </View>
              {community.status === 'archived' ? (
                <Text
                  style={[styles.archived, { color: theme.colors.warning }]}
                >
                  已归档
                </Text>
              ) : null}
            </View>
            <Text
              numberOfLines={2}
              style={[styles.description, { color: theme.colors.textMuted }]}
            >
              {community.description || '这个社区还没有简介'}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <StatCell
            label="成员"
            value={stats?.memberCount ?? community.memberCount}
          />
          <StatCell
            label="作品"
            value={stats?.workCount ?? community.workCount}
          />
          <StatCell label="阅读" value={stats?.totalUniqueViews ?? 0} />
          <StatCell label="收藏" value={stats?.totalSaves ?? 0} />
        </View>

        <View style={styles.actions}>
          {!community.joined ? (
            <View style={styles.actionWrap}>
              <AppButton
                label={join.isPending ? '加入中…' : '加入社区'}
                onPress={toggleJoin}
              />
            </View>
          ) : community.myRole !== 'owner' ? (
            <View style={styles.actionWrap}>
              <AppButton
                disabled={leave.isPending}
                label={leave.isPending ? '退出中…' : '退出社区'}
                onPress={toggleJoin}
                variant="ghost"
              />
            </View>
          ) : null}
          {canManage ? (
            <View style={styles.actionWrap}>
              <AppButton
                label="社区管理"
                onPress={() =>
                  navigation.navigate('CommunityManage', { communityId })
                }
                variant="ghost"
              />
            </View>
          ) : null}
        </View>
        {community.rules ? (
          <Text
            numberOfLines={3}
            style={[styles.rules, { color: theme.colors.textMuted }]}
          >
            社区规则：{community.rules}
          </Text>
        ) : null}
      </View>

      {community.latestAnnouncement ? (
        <View
          style={[
            styles.notice,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.noticeHeader}>
            <Icon
              color={theme.colors.primary}
              name="megaphone-outline"
              size={14}
            />
            <Text style={[styles.noticeTitle, { color: theme.colors.text }]}>
              {community.latestAnnouncement.title}
            </Text>
            {community.latestAnnouncement.pinned ? (
              <Text style={[styles.noticePin, { color: theme.colors.primary }]}>
                置顶
              </Text>
            ) : null}
          </View>
          {community.latestAnnouncement.body ? (
            <Text
              numberOfLines={2}
              style={[styles.noticeBody, { color: theme.colors.textMuted }]}
            >
              {community.latestAnnouncement.body}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          社区作品
        </Text>
        <View style={styles.feedTabs}>
          {FEEDS.map(item => {
            const active = item.value === feed;
            return (
              <Pressable
                accessibilityRole="button"
                key={item.value}
                onPress={() => setFeed(item.value)}
                style={[
                  styles.feedTab,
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
                    styles.feedTabText,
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
      </View>

      {worksQuery.isPending ? (
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          正在加载作品…
        </Text>
      ) : works.length === 0 ? (
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          {feed === 'latest'
            ? '这个社区还没有已发布作品。'
            : feed === 'pinned'
            ? '还没有置顶作品。'
            : '还没有精选作品。'}
        </Text>
      ) : (
        works.map(item => (
          <Pressable
            accessibilityRole="button"
            key={item.id}
            onPress={() =>
              navigation.navigate('ArticleDetail', { articleId: item.id })
            }
            style={[
              styles.workCard,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <CoverImage
              color={item.coverColor}
              style={styles.cover}
              uri={item.coverUrl}
            >
              <View style={styles.kindBadge}>
                <Text style={styles.kindBadgeText}>{kindLabel(item.kind)}</Text>
              </View>
            </CoverImage>
            <View style={styles.workText}>
              <Text
                numberOfLines={2}
                style={[styles.workTitle, { color: theme.colors.text }]}
              >
                {item.title}
              </Text>
              <Text
                numberOfLines={2}
                style={[styles.workExcerpt, { color: theme.colors.textMuted }]}
              >
                {item.excerpt}
              </Text>
              <Text
                style={[styles.workMeta, { color: theme.colors.textMuted }]}
              >
                {item.author.nickname} · {item.stats.uniqueViews}{' '}
                {item.kind === 'video' ? '播放' : '阅读'} · {item.stats.likes}{' '}
                点赞
              </Text>
            </View>
          </Pressable>
        ))
      )}

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          社区排行榜
        </Text>
        <View style={styles.feedTabs}>
          {BOARD_TABS.map(item => {
            const active = item.value === board;
            return (
              <Pressable
                accessibilityRole="button"
                key={item.value}
                onPress={() => setBoard(item.value)}
                style={[
                  styles.feedTab,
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
                    styles.feedTabText,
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
      </View>
      <View style={styles.windowRow}>
        {WINDOWS.map(item => {
          const active = item.value === timeWindow;
          return (
            <Pressable
              accessibilityRole="button"
              key={item.value}
              onPress={() => setTimeWindow(item.value)}
              style={[
                styles.windowChip,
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
                  styles.windowChipText,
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
      {board === 'members' ? (
        memberBoardQuery.isPending ? (
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            正在加载成员榜…
          </Text>
        ) : memberBoardQuery.isError ? (
          <Text style={[styles.hint, { color: theme.colors.danger }]}>
            {memberBoardQuery.error.message}
          </Text>
        ) : (memberBoardQuery.data ?? []).length === 0 ? (
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            该时间窗口暂无成员排行数据。
          </Text>
        ) : (
          (memberBoardQuery.data ?? []).map(row => (
            <Pressable
              accessibilityRole="button"
              key={row.member.user.id}
              onPress={() =>
                navigation.navigate('PersonDetail', {
                  userId: row.member.user.id,
                })
              }
              style={[
                styles.boardRow,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.boardRank,
                  {
                    color:
                      row.rank <= 3
                        ? theme.colors.primary
                        : theme.colors.textMuted,
                  },
                ]}
              >
                {row.rank}
              </Text>
              <View
                style={[
                  styles.boardAvatar,
                  { backgroundColor: row.member.user.avatarColor },
                ]}
              >
                <Text style={styles.boardAvatarText}>
                  {row.member.user.initial}
                </Text>
              </View>
              <View style={styles.boardText}>
                <Text
                  numberOfLines={1}
                  style={[styles.boardName, { color: theme.colors.text }]}
                >
                  {row.member.user.nickname}
                </Text>
                <Text
                  style={[styles.boardMeta, { color: theme.colors.textMuted }]}
                >
                  作品 {row.workCount} · 获赞 {row.likesReceived} · 评论{' '}
                  {row.commentCount}
                </Text>
              </View>
              <Text style={[styles.boardScore, { color: theme.colors.text }]}>
                {row.score} 分
              </Text>
            </Pressable>
          ))
        )
      ) : workBoardQuery.isPending ? (
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          正在加载作品榜…
        </Text>
      ) : workBoardQuery.isError ? (
        <Text style={[styles.hint, { color: theme.colors.danger }]}>
          {workBoardQuery.error.message}
        </Text>
      ) : (workBoardQuery.data ?? []).length === 0 ? (
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          该时间窗口暂无作品排行数据。
        </Text>
      ) : (
        (workBoardQuery.data ?? []).map(row => (
          <Pressable
            accessibilityRole="button"
            key={row.work.id}
            onPress={() =>
              navigation.navigate('ArticleDetail', { articleId: row.work.id })
            }
            style={[
              styles.boardRow,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.boardRank,
                {
                  color:
                    row.rank <= 3
                      ? theme.colors.primary
                      : theme.colors.textMuted,
                },
              ]}
            >
              {row.rank}
            </Text>
            <CoverImage
              color={row.work.coverColor}
              style={styles.boardCover}
              uri={row.work.coverUrl}
            />
            <View style={styles.boardText}>
              <Text
                numberOfLines={1}
                style={[styles.boardName, { color: theme.colors.text }]}
              >
                {row.work.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.boardMeta, { color: theme.colors.textMuted }]}
              >
                {kindLabel(row.work.kind)} · 评论 {row.commentCount}
              </Text>
            </View>
            <Text style={[styles.boardScore, { color: theme.colors.text }]}>
              {row.score} 分
            </Text>
          </Pressable>
        ))
      )}

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          成员 {community.memberCount}
        </Text>
      </View>
      {members.length === 0 ? (
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          还没有成员。
        </Text>
      ) : (
        members.map(item => (
          <Pressable
            accessibilityRole="button"
            key={item.user.id}
            onPress={() =>
              navigation.navigate('PersonDetail', { userId: item.user.id })
            }
            style={[
              styles.memberRow,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.memberAvatar,
                { backgroundColor: item.user.avatarColor },
              ]}
            >
              <Text style={styles.memberAvatarText}>{item.user.initial}</Text>
            </View>
            <View style={styles.memberText}>
              <View style={styles.nameRow}>
                <Text style={[styles.memberName, { color: theme.colors.text }]}>
                  {item.user.nickname}
                </Text>
                <Text
                  style={[styles.memberRole, { color: theme.colors.primary }]}
                >
                  {roleLabel(item.role)}
                </Text>
              </View>
              <Text
                style={[styles.memberMeta, { color: theme.colors.textMuted }]}
              >
                {item.badgeCount} 枚徽章 · {formatDate(item.joinedAt)} 加入
              </Text>
            </View>
            <Icon
              color={theme.colors.textMuted}
              name="chevron-forward"
              size={16}
            />
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

function StatCell({ label, value }: { label: string; value: number }) {
  const theme = useAppTheme();
  return (
    <View style={styles.statCell}>
      <Text style={[styles.statValue, { color: theme.colors.text }]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: theme.colors.textMuted }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  hero: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  heroText: {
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
    fontSize: 19,
    fontWeight: '800',
  },
  roleBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  archived: {
    fontSize: 11,
    fontWeight: '600',
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCell: {
    alignItems: 'center',
    flex: 1,
    gap: 2,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionWrap: {
    flex: 1,
  },
  rules: {
    fontSize: 11,
    lineHeight: 17,
  },
  notice: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  noticeTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  noticePin: {
    fontSize: 10,
    fontWeight: '700',
  },
  noticeBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  feedTabs: {
    flexDirection: 'row',
    gap: 6,
  },
  feedTab: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  feedTabText: {
    fontSize: 11,
    fontWeight: '600',
  },
  windowRow: {
    flexDirection: 'row',
    gap: 6,
  },
  windowChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  windowChipText: {
    fontSize: 10,
    fontWeight: '600',
  },
  boardRow: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  boardRank: {
    width: 18,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
  },
  boardAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardAvatarText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  boardCover: {
    width: 46,
    height: 32,
    borderRadius: 6,
  },
  boardText: {
    flex: 1,
    gap: 2,
  },
  boardName: {
    fontSize: 13,
    fontWeight: '600',
  },
  boardMeta: {
    fontSize: 11,
  },
  boardScore: {
    fontSize: 13,
    fontWeight: '800',
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
  workCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    gap: 10,
  },
  cover: {
    width: 92,
    height: 60,
    borderRadius: 8,
  },
  kindBadge: {
    position: 'absolute',
    left: 4,
    top: 4,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  kindBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '600',
  },
  workText: {
    flex: 1,
    gap: 4,
  },
  workTitle: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
  },
  workExcerpt: {
    fontSize: 12,
    lineHeight: 17,
  },
  workMeta: {
    fontSize: 11,
  },
  memberRow: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  memberAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  memberText: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    fontSize: 13,
    fontWeight: '600',
  },
  memberRole: {
    fontSize: 10,
    fontWeight: '700',
  },
  memberMeta: {
    fontSize: 11,
  },
});
