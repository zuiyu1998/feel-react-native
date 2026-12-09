import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMyArticles } from '../api/articles';
import { useMyProfile } from '../api/profile';
import { useSession } from '../api/session';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function MyProfileScreen({ navigation }: TabScreenProps<'Profile'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const profileQuery = useMyProfile();
  const myArticles = useMyArticles();
  useRefetchOnFocus();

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
        <StateView loading title="正在整理你的徽章墙…" />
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
  const articles = myArticles.data ?? [];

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
              徽章 {profile.wall.length} 枚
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

        <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
          第一印象预览 · 前 20（只读）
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

        <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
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

        <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
          我的作品
        </Text>

        {articles.length === 0 ? (
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            还没有作品：编辑器在 v1.1 开放，当前用种子文章演示数据链路。
          </Text>
        ) : (
          articles.map(article => (
            <Pressable
              key={article.id}
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('ArticleDetail', {
                  articleId: article.id,
                })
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
                <Text
                  numberOfLines={1}
                  style={[styles.rowTitle, { color: theme.colors.text }]}
                >
                  {article.title}
                </Text>
                <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                  {formatDate(article.publishedAt ?? article.updatedAt)}
                </Text>
              </View>
              <Icon
                color={theme.colors.textMuted}
                name="chevron-forward"
                size={18}
              />
            </Pressable>
          ))
        )}

        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          徽章由作品数据达标后派发：不能购买、不能隐藏、不能挑选，排序只由影响力决定。
        </Text>
      </ScrollView>
    </Screen>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 14,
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
  iconButton: {
    padding: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  hint: {
    fontSize: 11,
    lineHeight: 17,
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
});
