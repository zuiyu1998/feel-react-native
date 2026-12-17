import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useArticle,
  useToggleArticleLike,
  useToggleArticleSave,
} from '../api/articles';
import { useArticleComments } from '../api/comments';
import { useInfiniteQuestionAnswers } from '../api/questions';
import { useSession } from '../api/session';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { AppButton } from '../components/AppButton';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { WorkListItem } from '../mock/types';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';
import { AnswerCommentsModal } from './AnswerCommentsModal';

export function QuestionDetailScreen({
  route,
  navigation,
}: RootStackScreenProps<'QuestionDetail'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { questionId } = route.params;
  const articleQuery = useArticle(questionId);
  const answersQuery = useInfiniteQuestionAnswers(questionId);
  const session = useSession();
  const [commentItem, setCommentItem] = useState<WorkListItem | null>(null);
  useRefetchOnFocus();

  const signedIn = !!session.data?.signedIn;
  const currentUserId = session.data?.user?.id ?? null;
  const requireLogin = (message: string): boolean => {
    if (signedIn) {
      return true;
    }
    Alert.alert('需要登录', message, [
      { text: '取消', style: 'cancel' },
      { text: '去登录', onPress: () => navigation.navigate('Login') },
    ]);
    return false;
  };

  if (articleQuery.isPending || answersQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在打开问题…" />
      </Screen>
    );
  }

  if (articleQuery.isError || (answersQuery.isError && !answersQuery.data)) {
    return (
      <Screen>
        <StateView
          actionLabel="重试"
          description={
            articleQuery.error?.message ??
            (answersQuery.error as Error | null)?.message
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
  const answers = answersQuery.data?.pages.flat() ?? [];
  const hasNextPage = !!answersQuery.hasNextPage;

  const footer =
    answers.length === 0 ? undefined : answersQuery.isFetchingNextPage ? (
      <View style={styles.footer}>
        <ActivityIndicator color={theme.colors.primary} size="small" />
        <Text style={[styles.footerText, { color: theme.colors.textMuted }]}>
          正在加载更多回答…
        </Text>
      </View>
    ) : answersQuery.isFetchNextPageError ? (
      <Pressable
        accessibilityRole="button"
        onPress={() => answersQuery.fetchNextPage()}
        style={styles.footer}
      >
        <Text style={[styles.footerError, { color: theme.colors.danger }]}>
          加载失败，点击重试
        </Text>
      </Pressable>
    ) : hasNextPage ? (
      <Pressable
        accessibilityRole="button"
        onPress={() => answersQuery.fetchNextPage()}
        style={styles.footer}
      >
        <Text style={[styles.footerText, { color: theme.colors.textMuted }]}>
          下滑或点击加载更多回答
        </Text>
      </Pressable>
    ) : (
      <Text style={[styles.footerEnd, { color: theme.colors.textMuted }]}>
        没有更多回答了
      </Text>
    );

  return (
    <Screen>
      <FlatList
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 110 + insets.bottom },
        ]}
        data={answers}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyBox,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Icon
              color={theme.colors.textMuted}
              name="chatbubble-ellipses-outline"
              size={28}
            />
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
              还没有回答
            </Text>
            <Text style={[styles.emptyDesc, { color: theme.colors.textMuted }]}>
              来写第一条回答吧。
            </Text>
          </View>
        }
        ListFooterComponent={footer}
        ListHeaderComponent={
          <View>
            <View
              style={[
                styles.questionCard,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.kindChip}>
                <Icon
                  color={theme.colors.primary}
                  name="help-circle-outline"
                  size={13}
                />
                <Text
                  style={[styles.kindText, { color: theme.colors.primary }]}
                >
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
                  style={[
                    styles.avatar,
                    { backgroundColor: author.avatarColor },
                  ]}
                >
                  <Text style={styles.avatarText}>{author.initial}</Text>
                </View>
                <View style={styles.authorText}>
                  <Text
                    style={[styles.authorName, { color: theme.colors.text }]}
                  >
                    {author.nickname}
                  </Text>
                  <Text
                    style={[styles.meta, { color: theme.colors.textMuted }]}
                  >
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
            </View>

            <View style={styles.answersHeader}>
              <Text style={[styles.answersTitle, { color: theme.colors.text }]}>
                回答 {answers.length}
                {hasNextPage ? '+' : ''}
              </Text>
              {hasNextPage ? (
                <Text
                  style={[
                    styles.answersHint,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  下滑加载更多
                </Text>
              ) : null}
            </View>
          </View>
        }
        onEndReached={() => {
          if (hasNextPage && !answersQuery.isFetchingNextPage) {
            answersQuery.fetchNextPage();
          }
        }}
        onEndReachedThreshold={0.4}
        renderItem={({ item }) => (
          <AnswerCard
            item={item}
            onOpenComments={() => setCommentItem(item)}
            onPress={() =>
              navigation.navigate('ArticleDetail', { articleId: item.id })
            }
            requireLogin={requireLogin}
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

      {commentItem ? (
        <AnswerCommentsModal
          currentUserId={currentUserId}
          item={commentItem}
          onClose={() => setCommentItem(null)}
          requireLogin={requireLogin}
        />
      ) : null}
    </Screen>
  );
}

function AnswerCard({
  item,
  onOpenComments,
  onPress,
  requireLogin,
}: {
  item: WorkListItem;
  onOpenComments: () => void;
  onPress: () => void;
  requireLogin: (message: string) => boolean;
}) {
  const theme = useAppTheme();
  const toggleLike = useToggleArticleLike(item.id);
  const toggleSave = useToggleArticleSave(item.id);
  const commentsQuery = useArticleComments(item.id, { limit: 50 });

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(item.stats.likes);
  const [saved, setSaved] = useState(false);
  const [saveCount, setSaveCount] = useState(item.stats.savedBy);

  const threads = commentsQuery.data ?? [];
  const totalComments = threads.reduce(
    (sum, thread) => sum + 1 + thread.replies.length,
    0,
  );

  const handleLike = async () => {
    if (!requireLogin('登录后才能给回答点赞。')) {
      return;
    }
    try {
      const result = await toggleLike.mutateAsync();
      setLiked(result.liked);
      setLikeCount(count => count + (result.liked ? 1 : -1));
    } catch (error) {
      Alert.alert('操作失败', (error as Error).message);
    }
  };

  const handleSave = async () => {
    if (!requireLogin('登录后才能收藏回答。')) {
      return;
    }
    try {
      const result = await toggleSave.mutateAsync();
      setSaved(result.saved);
      setSaveCount(count => count + (result.saved ? 1 : -1));
    } catch (error) {
      Alert.alert('操作失败', (error as Error).message);
    }
  };

  return (
    <View
      style={[
        styles.answerCard,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={styles.answerHeader}
      >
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
            {formatDate(item.publishedAt ?? item.updatedAt)} ·{' '}
            {item.stats.uniqueViews} 阅读
          </Text>
        </View>
        <Icon color={theme.colors.textMuted} name="chevron-forward" size={16} />
      </Pressable>

      <Text style={[styles.answerBody, { color: theme.colors.text }]}>
        {item.excerpt}
      </Text>

      <View style={styles.actionsRow}>
        <Pressable
          accessibilityRole="button"
          disabled={toggleLike.isPending}
          onPress={handleLike}
          style={styles.actionButton}
        >
          <Text
            style={[
              styles.actionText,
              { color: liked ? theme.colors.danger : theme.colors.primary },
            ]}
          >
            {liked ? '已赞' : '点赞'} {likeCount}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={toggleSave.isPending}
          onPress={handleSave}
          style={styles.actionButton}
        >
          <Text
            style={[
              styles.actionText,
              { color: saved ? theme.colors.danger : theme.colors.primary },
            ]}
          >
            {saved ? '已收藏' : '收藏'} {saveCount}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onOpenComments}
          style={styles.actionButton}
        >
          <Text style={[styles.actionText, { color: theme.colors.primary }]}>
            评论 {totalComments}
          </Text>
        </Pressable>
        <View style={styles.actionSpacer} />
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={styles.actionButton}
        >
          <Text style={[styles.actionText, { color: theme.colors.textMuted }]}>
            查看详情 ›
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
  },
  questionCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
    marginBottom: 12,
  },
  kindChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  kindText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    lineHeight: 29,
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
  answersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  answersTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  answersHint: {
    fontSize: 11,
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
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 2,
  },
  actionButton: {
    paddingVertical: 2,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionSpacer: {
    flex: 1,
  },
  emptyBox: {
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyDesc: {
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  footerText: {
    fontSize: 12,
  },
  footerError: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerEnd: {
    fontSize: 11,
    textAlign: 'center',
    paddingVertical: 14,
  },
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
