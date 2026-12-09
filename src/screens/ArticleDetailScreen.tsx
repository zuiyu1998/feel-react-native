import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  useArticle,
  useRecordArticleView,
  useToggleArticleSave,
} from '../api/articles';
import {
  useAddComment,
  useArticleComments,
  useDeleteComment,
} from '../api/comments';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import { MAX_COMMENT_LENGTH } from '../mock/services';
import type { CommentWithAuthor } from '../mock/types';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function ArticleDetailScreen({
  route,
  navigation,
}: RootStackScreenProps<'ArticleDetail'>) {
  const { articleId } = route.params;
  const theme = useAppTheme();
  const articleQuery = useArticle(articleId);
  const recordView = useRecordArticleView(articleId);
  const toggleSave = useToggleArticleSave(articleId);
  const commentsQuery = useArticleComments(articleId);
  const addComment = useAddComment(articleId);
  const deleteComment = useDeleteComment();
  const session = useSession();
  const counted = useRef(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!counted.current) {
      counted.current = true;
      recordView.mutate();
    }
    // 只在进入页面时计一次 UV
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (articleQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在打开文章…" />
      </Screen>
    );
  }

  if (articleQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={articleQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => articleQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const { article, author, stats, saved, communityName } = articleQuery.data;
  const comments = commentsQuery.data ?? [];
  const currentUserId = session.data?.user?.id ?? null;

  const submitComment = () => {
    if (!session.data?.signedIn) {
      Alert.alert('需要登录', '登录后才能评论。', [
        { text: '取消', style: 'cancel' },
        { text: '去登录', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (draft.trim().length === 0) {
      Alert.alert('评论不能为空', '写点什么再发布吧。');
      return;
    }
    addComment.mutate(draft, {
      onSuccess: () => setDraft(''),
      onError: (error: Error) => Alert.alert('发布失败', error.message),
    });
  };

  const confirmDelete = (comment: CommentWithAuthor) => {
    Alert.alert('删除评论', '删除后不可恢复，确定删除？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () =>
          deleteComment.mutate(comment.id, {
            onError: (error: Error) => Alert.alert('删除失败', error.message),
          }),
      },
    ]);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
          #{communityName} ·{' '}
          {formatDate(article.publishedAt ?? article.updatedAt)}
        </Text>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {article.title}
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={() =>
            navigation.navigate('PersonDetail', { userId: author.id })
          }
          style={[
            styles.authorRow,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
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
              看看 TA 的第一印象
            </Text>
          </View>
          <Icon
            color={theme.colors.textMuted}
            name="chevron-forward"
            size={18}
          />
        </Pressable>

        <Text style={[styles.body, { color: theme.colors.text }]}>
          {article.body}
        </Text>

        <View style={styles.statsRow}>
          <Text style={[styles.stat, { color: theme.colors.textMuted }]}>
            👁 {stats.uniqueViews} 人读过 · 阅读 {stats.views}
          </Text>
          <Text style={[styles.stat, { color: theme.colors.textMuted }]}>
            ★ {stats.savedBy} 收藏
          </Text>
        </View>

        <AppButton
          disabled={toggleSave.isPending}
          icon={saved ? 'star' : 'star-outline'}
          label={saved ? '已收藏' : '收藏'}
          onPress={() => {
            if (!session.data?.signedIn) {
              Alert.alert('需要登录', '登录后才能收藏文章。', [
                { text: '取消', style: 'cancel' },
                { text: '去登录', onPress: () => navigation.navigate('Login') },
              ]);
              return;
            }
            toggleSave.mutate();
          }}
          variant={saved ? 'ghost' : 'primary'}
        />

        <View style={styles.commentSection}>
          <Text
            style={[styles.sectionTitle, { color: theme.colors.textMuted }]}
          >
            评论 {comments.length} 条
          </Text>

          <View
            style={[
              styles.composer,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <TextInput
              accessibilityLabel="写评论"
              maxLength={MAX_COMMENT_LENGTH}
              multiline
              onChangeText={setDraft}
              placeholder={
                session.data?.signedIn ? '说点什么…' : '登录后参与评论'
              }
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.input, { color: theme.colors.text }]}
              value={draft}
            />
            <View style={styles.composerFooter}>
              <Text style={[styles.counter, { color: theme.colors.textMuted }]}>
                {draft.length}/{MAX_COMMENT_LENGTH}
              </Text>
              <AppButton
                disabled={addComment.isPending}
                label="发布"
                onPress={submitComment}
              />
            </View>
          </View>

          {commentsQuery.isPending ? (
            <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
              正在加载评论…
            </Text>
          ) : null}
          {commentsQuery.isError ? (
            <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
              评论加载失败，下拉或重进页面重试。
            </Text>
          ) : null}
          {comments.length === 0 && !commentsQuery.isPending ? (
            <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
              还没有评论，来写第一条。
            </Text>
          ) : null}

          {comments.map(comment => (
            <View
              key={comment.id}
              style={[
                styles.comment,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.commentHeader}>
                <View
                  style={[
                    styles.commentAvatar,
                    { backgroundColor: comment.author.avatarColor },
                  ]}
                >
                  <Text style={styles.commentAvatarText}>
                    {comment.author.initial}
                  </Text>
                </View>
                <Text
                  style={[styles.commentName, { color: theme.colors.text }]}
                >
                  {comment.author.nickname}
                </Text>
                <Text
                  style={[
                    styles.commentTime,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  {formatDateTime(comment.createdAt)}
                </Text>
                {comment.author.id === currentUserId ? (
                  <Pressable
                    accessibilityLabel="删除评论"
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => confirmDelete(comment)}
                  >
                    <Text
                      style={[
                        styles.deleteText,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      删除
                    </Text>
                  </Pressable>
                ) : null}
              </View>
              <Text style={[styles.commentBody, { color: theme.colors.text }]}>
                {comment.body}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getMonth() + 1}/${date.getDate()} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 14,
  },
  meta: {
    fontSize: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 30,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  authorText: {
    flex: 1,
    gap: 3,
  },
  authorName: {
    fontSize: 15,
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 26,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  stat: {
    fontSize: 12,
  },
  commentSection: {
    gap: 10,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  composer: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  input: {
    fontSize: 14,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  composerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counter: {
    fontSize: 11,
  },
  comment: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  commentAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentAvatarText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  commentName: {
    fontSize: 13,
    fontWeight: '600',
  },
  commentTime: {
    flex: 1,
    fontSize: 11,
  },
  deleteText: {
    fontSize: 11,
  },
  commentBody: {
    fontSize: 14,
    lineHeight: 21,
  },
});
