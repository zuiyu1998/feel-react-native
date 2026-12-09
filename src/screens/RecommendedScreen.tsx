import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useRecommendedArticles } from '../api/articles';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { CommunityArticle } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function RecommendedScreen({
  navigation,
}: TabScreenProps<'Recommended'>) {
  const theme = useAppTheme();
  const articlesQuery = useRecommendedArticles();
  useRefetchOnFocus();

  if (articlesQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在挑选推荐文章…" />
      </Screen>
    );
  }

  if (articlesQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={articlesQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => articlesQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const articles = articlesQuery.data ?? [];

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.content}
        data={articles}
        ItemSeparatorComponent={Separator}
        keyExtractor={item => item.article.id}
        ListEmptyComponent={
          <StateView
            description="等社区里出现第一篇文章，再回来看看。"
            icon="flame-outline"
            title="还没有可推荐的文章"
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              推荐
            </Text>
            <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
              按热度排序：去重阅读 + 收藏
              ×5；点文章看正文，再点作者进入第一印象。
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <ArticleRow
            index={index}
            item={item}
            onPress={() =>
              navigation.navigate('ArticleDetail', {
                articleId: item.article.id,
              })
            }
          />
        )}
      />
    </Screen>
  );
}

function ArticleRow({
  item,
  index,
  onPress,
}: {
  item: CommunityArticle;
  index: number;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const { article, author, stats } = item;
  const rank = index + 1;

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
      <Text
        style={[
          styles.rank,
          {
            color: rank <= 3 ? theme.colors.primary : theme.colors.textMuted,
          },
        ]}
      >
        {rank}
      </Text>
      <View style={styles.rowText}>
        <Text
          numberOfLines={2}
          style={[styles.articleTitle, { color: theme.colors.text }]}
        >
          {article.title}
        </Text>
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
          {author.nickname} · {stats.uniqueViews} 人读过 · {stats.savedBy} 收藏
          · {formatDate(article.publishedAt ?? article.updatedAt)}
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
  rank: {
    width: 22,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  rowText: {
    flex: 1,
    gap: 5,
  },
  articleTitle: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  meta: {
    fontSize: 12,
  },
  separator: {
    height: 8,
  },
});
