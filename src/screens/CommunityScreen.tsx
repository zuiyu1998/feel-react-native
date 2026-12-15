import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useCommunityArticles } from '../api/articles';
import { useCommunityMembers } from '../api/impressions';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { CommunityMember, WorkListItem } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

const FEATURED_ARTICLE_LIMIT = 5;

export function CommunityScreen({ navigation }: TabScreenProps<'Community'>) {
  const theme = useAppTheme();
  const membersQuery = useCommunityMembers();
  const articlesQuery = useCommunityArticles();
  useRefetchOnFocus();

  if (membersQuery.isPending || articlesQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在加载社区…" />
      </Screen>
    );
  }

  if (membersQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={membersQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => membersQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const members = membersQuery.data ?? [];
  const articles = (articlesQuery.data ?? []).filter(
    item => item.kind === 'article' || item.kind === 'video',
  );
  const featured = articles.slice(0, FEATURED_ARTICLE_LIMIT);

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={members}
        ItemSeparatorComponent={Separator}
        keyExtractor={item => item.user.id}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.community, { color: theme.colors.text }]}>
              #跑步
            </Text>
            <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
              成员 {members.length} 位 · 代表作 {articles.length} 篇
            </Text>

            <Text
              style={[styles.sectionTitle, { color: theme.colors.textMuted }]}
            >
              代表作
            </Text>

            {articlesQuery.isError ? (
              <Text style={[styles.hint, { color: theme.colors.danger }]}>
                代表作加载失败，点此重试
              </Text>
            ) : null}

            {featured.map(item => (
              <ArticleRow
                key={item.id}
                item={item}
                onPress={() =>
                  navigation.navigate('ArticleDetail', {
                    articleId: item.id,
                  })
                }
              />
            ))}

            {articles.length > FEATURED_ARTICLE_LIMIT ? (
              <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                共 {articles.length} 篇 · 展示最新 {FEATURED_ARTICLE_LIMIT} 篇
              </Text>
            ) : null}

            {articles.length === 0 ? (
              <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                社区还没有文章，等第一篇作品。
              </Text>
            ) : null}

            <Text
              style={[styles.sectionTitle, { color: theme.colors.textMuted }]}
            >
              成员
            </Text>
            <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
              点成员查看 TA 的第一印象
            </Text>
          </View>
        }
        ListEmptyComponent={
          <StateView
            description="等第一个成员加入，再回来看看。"
            icon="people-outline"
            title="社区还没有成员"
          />
        }
        renderItem={({ item }) => (
          <MemberRow
            member={item}
            onPress={() =>
              navigation.navigate('PersonDetail', { userId: item.user.id })
            }
          />
        )}
      />
    </Screen>
  );
}

function ArticleRow({
  item,
  onPress,
}: {
  item: WorkListItem;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const { author, stats } = item;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.articleRow,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.articleText}>
        <Text
          numberOfLines={2}
          style={[styles.articleTitle, { color: theme.colors.text }]}
        >
          {item.title}
        </Text>
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
          {author.nickname} · {stats.uniqueViews} 人读过 · {stats.savedBy} 收藏
          · {formatDate(item.publishedAt ?? item.updatedAt)}
        </Text>
      </View>
      <Icon color={theme.colors.textMuted} name="chevron-forward" size={18} />
    </Pressable>
  );
}

function MemberRow({
  member,
  onPress,
}: {
  member: CommunityMember;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const { user, badgeCount, lastActiveAt } = member;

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
      <View style={[styles.avatar, { backgroundColor: user.avatarColor }]}>
        <Text style={styles.avatarText}>{user.initial}</Text>
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.nickname, { color: theme.colors.text }]}>
          {user.nickname}
        </Text>
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
          徽章 {badgeCount} 枚 · 活跃于 {formatActive(lastActiveAt)}
        </Text>
      </View>
      <Icon color={theme.colors.textMuted} name="chevron-forward" size={18} />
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

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    gap: 10,
    marginBottom: 14,
  },
  community: {
    fontSize: 20,
    fontWeight: '700',
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: 4,
  },
  articleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  articleText: {
    flex: 1,
    gap: 5,
  },
  articleTitle: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  rowText: {
    flex: 1,
    gap: 3,
  },
  nickname: {
    fontSize: 15,
    fontWeight: '600',
  },
  meta: {
    fontSize: 12,
  },
  separator: {
    height: 8,
  },
});
