import { useRef, useState } from 'react';
import type { ComponentProps, ElementRef } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMyProfile } from '../api/profile';
import { useLogout, useSession } from '../api/session';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { CommunityArticle } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function MyProfileScreen({ navigation }: TabScreenProps<'Profile'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const profileQuery = useMyProfile();
  const logout = useLogout();
  useRefetchOnFocus();

  const scrollRef = useRef<ElementRef<typeof ScrollView>>(null);
  const [worksY, setWorksY] = useState(0);

  if (session.isPending) {
    return (
      <Screen>
        <StateView loading title="正在读取登录状态…" />
      </Screen>
    );
  }

  if (!session.data?.signedIn) {
    return (
      <Screen>
        <View style={[styles.guestHeader, { paddingTop: insets.top + 8 }]}>
          <Pressable
            accessibilityLabel="设置"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => navigation.navigate('Settings')}
            style={styles.iconButton}
          >
            <Icon
              color={theme.colors.textMuted}
              name="settings-outline"
              size={20}
            />
          </Pressable>
        </View>
        <StateView
          actionIcon="log-in-outline"
          actionLabel="登录"
          description="登录后才能查看自己的徽章墙与作品；游客仍可浏览社区。"
          icon="person-outline"
          onAction={() => navigation.navigate('Login')}
          title="还没有登录"
        />
      </Screen>
    );
  }

  if (profileQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在整理你的主页…" />
      </Screen>
    );
  }

  if (profileQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={profileQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => profileQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const profile = profileQuery.data;
  const { stats } = profile;

  const confirmLogout = () => {
    Alert.alert('退出登录', '退出后只能浏览，写操作需要重新登录。', [
      { text: '取消', style: 'cancel' },
      {
        text: '退出',
        style: 'destructive',
        onPress: () => logout.mutate(),
      },
    ]);
  };

  const scrollToWorks = () => {
    scrollRef.current?.scrollTo({
      y: Math.max(worksY - 12, 0),
      animated: true,
    });
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 },
        ]}
        ref={scrollRef}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: profile.user.avatarColor },
            ]}
          >
            <Text style={styles.avatarText}>{profile.user.initial}</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={[styles.nickname, { color: theme.colors.text }]}>
              {profile.user.nickname}
            </Text>
            <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
              徽章 {profile.wall.length} 枚 · 作品 {stats.workCount} 篇
            </Text>
          </View>
          <Pressable
            accessibilityLabel="编辑资料"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => navigation.navigate('EditProfile')}
            style={styles.iconButton}
          >
            <Icon
              color={theme.colors.textMuted}
              name="create-outline"
              size={20}
            />
          </Pressable>
          <Pressable
            accessibilityLabel="设置"
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => navigation.navigate('Settings')}
            style={styles.iconButton}
          >
            <Icon
              color={theme.colors.textMuted}
              name="settings-outline"
              size={20}
            />
          </Pressable>
        </View>

        <View
          style={[
            styles.statsRow,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <StatCell label="作品" value={stats.workCount} />
          <View
            style={[
              styles.statDivider,
              { backgroundColor: theme.colors.border },
            ]}
          />
          <StatCell label="被读过" value={stats.totalUniqueViews} />
          <View
            style={[
              styles.statDivider,
              { backgroundColor: theme.colors.border },
            ]}
          />
          <StatCell label="收藏" value={stats.totalSaves} />
        </View>

        <View onLayout={event => setWorksY(event.nativeEvent.layout.y)}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              创作数据
            </Text>
            {profile.recentWorks.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={scrollToWorks}
              >
                <Text
                  style={[
                    styles.sectionLink,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  全部 ›
                </Text>
              </Pressable>
            ) : null}
          </View>

          {profile.recentWorks.length === 0 ? (
            <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
              还没有作品：编辑器在 v1.1 开放，当前用种子文章演示数据链路。
            </Text>
          ) : (
            <ScrollView
              contentContainerStyle={styles.worksRow}
              horizontal
              showsHorizontalScrollIndicator={false}
            >
              {profile.recentWorks.map(item => (
                <WorkCard
                  item={item}
                  key={item.article.id}
                  onPress={() =>
                    navigation.navigate('ArticleDetail', {
                      articleId: item.article.id,
                    })
                  }
                />
              ))}
            </ScrollView>
          )}
        </View>

        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          第一印象 · 前 20（只读）
        </Text>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          这是别人在详情页看到的样子：由影响力决定，不能调整、不能隐藏。
        </Text>

        <View style={styles.grid}>
          {profile.preview.map(badge => (
            <Pressable
              key={badge.grantId}
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('BadgeDetail', { grantId: badge.grantId })
              }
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
              <Text
                style={[styles.tileInfluence, { color: theme.colors.primary }]}
              >
                影响力 {badge.influence}
              </Text>
            </Pressable>
          ))}
        </View>

        {profile.preview.length === 0 ? (
          <StateView
            description="去社区读文章吧，数据达标后就会有第一枚徽章。"
            icon="albums-outline"
            title="还没有徽章"
          />
        ) : null}

        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          全部徽章
        </Text>

        {profile.wall.map(badge => (
          <Pressable
            key={badge.grantId}
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate('BadgeDetail', { grantId: badge.grantId })
            }
            style={[
              styles.row,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                {badge.name}
              </Text>
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                影响力 {badge.influence} · {formatDate(badge.awardedAt)}
              </Text>
            </View>
            <Icon
              color={theme.colors.textMuted}
              name="chevron-forward"
              size={18}
            />
          </Pressable>
        ))}

        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          快捷入口
        </Text>
        <View style={styles.quickGrid}>
          <QuickEntry
            icon="create-outline"
            label="编辑资料"
            hint="昵称 / 头像颜色"
            onPress={() => navigation.navigate('EditProfile')}
          />
          <QuickEntry
            icon="albums-outline"
            label="我的作品"
            hint={`${stats.workCount} 篇`}
            onPress={scrollToWorks}
          />
          <QuickEntry
            icon="settings-outline"
            label="设置"
            hint="主题 / 通知"
            onPress={() => navigation.navigate('Settings')}
          />
          {__DEV__ ? (
            <QuickEntry
              icon="construct-outline"
              label="开发面板"
              hint="模拟 / 派发"
              onPress={() => navigation.navigate('DevPanel')}
            />
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={confirmLogout}
          style={[styles.logout, { borderColor: theme.colors.border }]}
        >
          <Text style={[styles.logoutText, { color: theme.colors.textMuted }]}>
            退出登录
          </Text>
        </Pressable>
      </ScrollView>
    </Screen>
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

function WorkCard({
  item,
  onPress,
}: {
  item: CommunityArticle;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const { article, stats } = item;
  const isVideo = article.kind === 'video';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.workCard}
    >
      <View style={[styles.workCover, { backgroundColor: article.coverColor }]}>
        <Icon color="#ffffff" name={isVideo ? 'play' : 'reader'} size={16} />
        {isVideo && article.durationSeconds ? (
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>
              {formatDuration(article.durationSeconds)}
            </Text>
          </View>
        ) : null}
      </View>
      <Text
        numberOfLines={1}
        style={[styles.workTitle, { color: theme.colors.text }]}
      >
        {article.title}
      </Text>
      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {stats.uniqueViews} {isVideo ? '播放' : '阅读'}
      </Text>
    </Pressable>
  );
}

function QuickEntry({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: ComponentProps<typeof Icon>['name'];
  label: string;
  hint: string;
  onPress: () => void;
}) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.quickEntry,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Icon color={theme.colors.primary} name={icon} size={20} />
      <View style={styles.quickText}>
        <Text style={[styles.quickLabel, { color: theme.colors.text }]}>
          {label}
        </Text>
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  guestHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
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
  iconButton: {
    padding: 6,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  sectionLink: {
    fontSize: 12,
  },
  hint: {
    fontSize: 11,
    lineHeight: 17,
  },
  worksRow: {
    gap: 10,
    paddingBottom: 2,
  },
  workCard: {
    width: 150,
    gap: 6,
  },
  workCover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  durationBadge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  durationText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '600',
  },
  workTitle: {
    fontSize: 13,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '31.5%',
    minHeight: 84,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickEntry: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  quickText: {
    flex: 1,
    gap: 2,
  },
  quickLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  logout: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
