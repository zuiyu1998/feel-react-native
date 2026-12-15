import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useArticle } from '../api/articles';
import { useQuestionAnswers } from '../api/questions';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { AppButton } from '../components/AppButton';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { WorkListItem } from '../mock/types';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function QuestionDetailScreen({
  route,
  navigation,
}: RootStackScreenProps<'QuestionDetail'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { questionId } = route.params;
  const articleQuery = useArticle(questionId);
  const answersQuery = useQuestionAnswers(questionId);
  useRefetchOnFocus();

  if (articleQuery.isPending || answersQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在打开问题…" />
      </Screen>
    );
  }

  if (articleQuery.isError || answersQuery.isError) {
    return (
      <Screen>
        <StateView
          actionLabel="重试"
          description={
            articleQuery.error?.message ?? answersQuery.error?.message
          }
          icon="cloud-offline-outline"
          onAction={() => {
            articleQuery.refetch();
            answersQuery.refetch();
          }}
          title="加载失败"
        />
      </Screen>
    );
  }

  const { article, author, stats } = articleQuery.data;
  const answers = answersQuery.data ?? [];

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.content}
        data={answers}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <StateView
            description="还没有回答，来写第一条回答吧。"
            icon="chatbubble-ellipses-outline"
            title="还没有回答"
          />
        }
        ListHeaderComponent={
          <View style={styles.question}>
            <View
              style={[
                styles.kindChip,
                {
                  backgroundColor: theme.colors.card,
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
            <Text style={[styles.title, { color: theme.colors.text }]}>
              {article.title}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                navigation.navigate('PersonDetail', { userId: author.id })
              }
              style={styles.authorRow}
            >
              <View
                style={[styles.avatar, { backgroundColor: author.avatarColor }]}
              >
                <Text style={styles.avatarText}>{author.initial}</Text>
              </View>
              <View style={styles.authorText}>
                <Text style={[styles.authorName, { color: theme.colors.text }]}>
                  {author.nickname}
                </Text>
                <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                  {formatDate(article.publishedAt ?? article.updatedAt)} ·{' '}
                  {stats.uniqueViews} 阅读 · {stats.likes} 点赞
                </Text>
              </View>
            </Pressable>
            {article.body ? (
              <Text style={[styles.body, { color: theme.colors.text }]}>
                {article.body}
              </Text>
            ) : null}
            <Text style={[styles.answersTitle, { color: theme.colors.text }]}>
              回答 {answers.length}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <AnswerCard
            item={item}
            onPress={() =>
              navigation.navigate('ArticleDetail', { articleId: item.id })
            }
          />
        )}
        showsVerticalScrollIndicator={false}
      />

      <View
        style={[
          styles.bar,
          {
            borderTopColor: theme.colors.border,
            backgroundColor: theme.colors.card,
            paddingBottom: insets.bottom + 10,
          },
        ]}
      >
        <AppButton
          icon="create-outline"
          label="写回答"
          onPress={() => navigation.navigate('WriteAnswer', { questionId })}
        />
      </View>
    </Screen>
  );
}

function AnswerCard({
  item,
  onPress,
}: {
  item: WorkListItem;
  onPress: () => void;
}) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[
        styles.answerCard,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.answerHeader}>
        <View
          style={[styles.avatar, { backgroundColor: item.author.avatarColor }]}
        >
          <Text style={styles.avatarText}>{item.author.initial}</Text>
        </View>
        <View style={styles.authorText}>
          <Text style={[styles.authorName, { color: theme.colors.text }]}>
            {item.author.nickname}
          </Text>
          <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
            {formatDate(item.publishedAt ?? item.updatedAt)}
          </Text>
        </View>
        <Icon color={theme.colors.textMuted} name="chevron-forward" size={16} />
      </View>
      <Text
        numberOfLines={4}
        style={[styles.answerBody, { color: theme.colors.text }]}
      >
        {item.excerpt}
      </Text>
      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {item.stats.uniqueViews} 阅读 · {item.stats.savedBy} 收藏 ·{' '}
        {item.stats.likes} 点赞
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
    padding: 16,
    paddingBottom: 32,
  },
  question: {
    gap: 10,
    marginBottom: 8,
  },
  kindChip: {
    alignSelf: 'flex-start',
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
  title: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 30,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  authorText: {
    flex: 1,
    gap: 2,
  },
  authorName: {
    fontSize: 13,
    fontWeight: '600',
  },
  meta: {
    fontSize: 11,
  },
  body: {
    fontSize: 15,
    lineHeight: 24,
  },
  answersTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 8,
  },
  answerCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
    marginBottom: 10,
  },
  answerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  answerBody: {
    fontSize: 14,
    lineHeight: 21,
  },
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
});
