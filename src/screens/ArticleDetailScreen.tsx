import { useEffect, useRef, useState } from 'react';
import type { ElementRef } from 'react';
import {
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useArticle,
  useRecordArticleView,
  useToggleArticleLike,
  useToggleArticleSave,
} from '../api/articles';
import {
  useAddComment,
  useArticleComments,
  useDeleteComment,
} from '../api/comments';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { CoverImage } from '../components/CoverImage';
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
  const toggleLike = useToggleArticleLike(articleId);
  const commentsQuery = useArticleComments(articleId);
  const addComment = useAddComment(articleId);
  const deleteComment = useDeleteComment();
  const session = useSession();
  const insets = useSafeAreaInsets();
  const counted = useRef(false);
  const [draft, setDraft] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    nickname: string;
  } | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollRef = useRef<ElementRef<typeof ScrollView>>(null);
  const [commentsY, setCommentsY] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', event =>
      setKeyboardHeight(event.endCoordinates.height),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardHeight(0),
    );

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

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

  const { article, author, stats, saved, liked, communityName } =
    articleQuery.data;
  const threads = commentsQuery.data ?? [];
  const totalComments = threads.reduce(
    (sum, thread) => sum + 1 + thread.replies.length,
    0,
  );
  const currentUserId = session.data?.user?.id ?? null;

  const requireLogin = (message: string, action: () => void) => {
    if (session.data?.signedIn) {
      action();
      return;
    }
    Alert.alert('需要登录', message, [
      { text: '取消', style: 'cancel' },
      { text: '去登录', onPress: () => navigation.navigate('Login') },
    ]);
  };

  const submitComment = () => {
    requireLogin('登录后才能评论。', () => {
      if (draft.trim().length === 0) {
        Alert.alert('评论不能为空', '写点什么再发布吧。');
        return;
      }
      addComment.mutate(
        { body: draft },
        {
          onSuccess: () => {
            setDraft('');
            setComposerOpen(false);
          },
          onError: (error: Error) => Alert.alert('发布失败', error.message),
        },
      );
    });
  };

  const submitReply = () => {
    if (!replyTarget) {
      return;
    }
    requireLogin('登录后才能回复。', () => {
      if (replyDraft.trim().length === 0) {
        Alert.alert('回复不能为空', '写点什么再发布吧。');
        return;
      }
      addComment.mutate(
        { body: replyDraft, parentId: replyTarget.id },
        {
          onSuccess: () => {
            setReplyDraft('');
            setReplyTarget(null);
          },
          onError: (error: Error) => Alert.alert('回复失败', error.message),
        },
      );
    });
  };

  const confirmDelete = (comment: CommentWithAuthor) => {
    const isRoot = !comment.parentId;
    Alert.alert(
      '删除评论',
      isRoot
        ? '删除后不可恢复，该评论下的回复也会一起删除。'
        : '删除后不可恢复，确定删除？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () =>
            deleteComment.mutate(comment.id, {
              onError: (error: Error) => Alert.alert('删除失败', error.message),
            }),
        },
      ],
    );
  };

  const startReply = (comment: CommentWithAuthor) => {
    requireLogin('登录后才能回复。', () => {
      setReplyDraft('');
      setReplyTarget({ id: comment.id, nickname: comment.author.nickname });
    });
  };

  const composerVisible = Boolean(replyTarget) || composerOpen;

  const scrollToComments = () => {
    scrollRef.current?.scrollTo({
      y: Math.max(commentsY - 80, 0),
      animated: true,
    });
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 96 + insets.bottom },
        ]}
        keyboardShouldPersistTaps="handled"
        ref={scrollRef}
      >
        <CoverImage
          color={article.coverColor}
          style={styles.cover}
          uri={article.coverUrl}
        >
          <View style={styles.coverBadge}>
            <Icon
              color="#ffffff"
              name={article.kind === 'video' ? 'play' : 'reader'}
              size={12}
            />
            <Text style={styles.coverBadgeText}>
              {article.kind === 'video'
                ? '视频'
                : article.kind === 'question'
                ? '提问'
                : article.kind === 'answer'
                ? '回答'
                : '图文'}
            </Text>
          </View>
          {article.kind === 'video' ? (
            <>
              <View style={styles.playCircle}>
                <Icon color="#ffffff" name="play" size={30} />
              </View>
              {article.durationSeconds ? (
                <View style={styles.durationBadge}>
                  <Text style={styles.durationText}>
                    {formatDuration(article.durationSeconds)}
                  </Text>
                </View>
              ) : null}
            </>
          ) : null}
        </CoverImage>

        <View style={styles.bodyContent}>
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
                {communityName} ·{' '}
                {formatDate(article.publishedAt ?? article.updatedAt)} ·{' '}
                {stats.uniqueViews} {article.kind === 'video' ? '播放' : '阅读'}
              </Text>
            </View>
            <Icon
              color={theme.colors.textMuted}
              name="chevron-forward"
              size={18}
            />
          </Pressable>

          {article.kind === 'video' ? (
            <Text style={[styles.body, { color: theme.colors.text }]}>
              视频内容为演示占位：MVP 不接入播放器，仅展示封面、时长与统计数据。
            </Text>
          ) : (
            <Text style={[styles.body, { color: theme.colors.text }]}>
              {article.body}
            </Text>
          )}

          <View
            onLayout={event => setCommentsY(event.nativeEvent.layout.y)}
            style={styles.commentSection}
          >
            <Text
              style={[styles.sectionTitle, { color: theme.colors.textMuted }]}
            >
              评论 {totalComments} 条
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                requireLogin('登录后才能评论。', () => setComposerOpen(true))
              }
              style={[
                styles.composerTrigger,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.placeholderText,
                  { color: theme.colors.textMuted },
                ]}
              >
                {session.data?.signedIn ? '说点什么…' : '登录后参与评论'}
              </Text>
            </Pressable>

            {commentsQuery.isPending ? (
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                正在加载评论…
              </Text>
            ) : null}
            {commentsQuery.isError ? (
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                评论加载失败，重进页面重试。
              </Text>
            ) : null}
            {threads.length === 0 && !commentsQuery.isPending ? (
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                还没有评论，来写第一条。
              </Text>
            ) : null}

            {threads.map(thread => {
              const { comment, replies } = thread;

              return (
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
                  <CommentHeader
                    comment={comment}
                    isMine={comment.author.id === currentUserId}
                    onDelete={() => confirmDelete(comment)}
                  />
                  <Text
                    style={[styles.commentBody, { color: theme.colors.text }]}
                  >
                    {comment.body}
                  </Text>
                  <CommentActions
                    label={
                      replies.length > 0 ? `${replies.length} 条回复` : '回复'
                    }
                    onReply={() => startReply(comment)}
                  />

                  {replies.length > 0 ? (
                    <View
                      style={[
                        styles.replies,
                        { borderLeftColor: theme.colors.border },
                      ]}
                    >
                      {replies.map(reply => (
                        <View key={reply.id} style={styles.reply}>
                          <CommentHeader
                            compact
                            comment={reply}
                            isMine={reply.author.id === currentUserId}
                            onDelete={() => confirmDelete(reply)}
                          />
                          <Text
                            style={[
                              styles.commentBody,
                              { color: theme.colors.text },
                            ]}
                          >
                            {reply.replyToNickname ? (
                              <Text style={{ color: theme.colors.textMuted }}>
                                回复 @{reply.replyToNickname}：
                              </Text>
                            ) : null}
                            {reply.body}
                          </Text>
                          <CommentActions
                            label="回复"
                            onReply={() => startReply(reply)}
                          />
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {!composerVisible ? (
        <View
          style={[
            styles.actionBar,
            {
              backgroundColor: theme.colors.card,
              borderTopColor: theme.colors.border,
              paddingBottom: insets.bottom + 6,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              requireLogin('登录后才能收藏作品。', () => toggleSave.mutate())
            }
            style={styles.actionItem}
          >
            <Icon
              color={saved ? theme.colors.primary : theme.colors.textMuted}
              name={saved ? 'star' : 'star-outline'}
              size={20}
            />
            <Text
              style={[
                styles.actionLabel,
                {
                  color: saved ? theme.colors.primary : theme.colors.textMuted,
                },
              ]}
            >
              {saved ? '已收藏' : '收藏'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              requireLogin('登录后才能点赞。', () => toggleLike.mutate())
            }
            style={styles.actionItem}
          >
            <Icon
              color={liked ? theme.colors.primary : theme.colors.textMuted}
              name={liked ? 'thumbs-up' : 'thumbs-up-outline'}
              size={20}
            />
            <Text
              style={[
                styles.actionLabel,
                {
                  color: liked ? theme.colors.primary : theme.colors.textMuted,
                },
              ]}
            >
              {stats.likes}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={scrollToComments}
            style={styles.actionItem}
          >
            <Icon
              color={theme.colors.textMuted}
              name="chatbubble-outline"
              size={20}
            />
            <Text
              style={[styles.actionLabel, { color: theme.colors.textMuted }]}
            >
              评论 {totalComments}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              requireLogin('登录后才能评论。', () => setComposerOpen(true))
            }
            style={styles.actionItem}
          >
            <Icon
              color={theme.colors.textMuted}
              name="create-outline"
              size={20}
            />
            <Text
              style={[styles.actionLabel, { color: theme.colors.textMuted }]}
            >
              写评论
            </Text>
          </Pressable>
        </View>
      ) : null}

      {composerVisible ? (
        <View
          style={[
            styles.replyBar,
            {
              bottom: Math.max(keyboardHeight, insets.bottom),
              backgroundColor: theme.colors.card,
              borderTopColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.replyBarHeader}>
            <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
              {replyTarget ? `回复 @${replyTarget.nickname}` : '写评论'}
            </Text>
            <Text style={[styles.counter, { color: theme.colors.textMuted }]}>
              {(replyTarget ? replyDraft : draft).length}/{MAX_COMMENT_LENGTH}
            </Text>
          </View>
          <TextInput
            accessibilityLabel={
              replyTarget ? `回复 ${replyTarget.nickname}` : '写评论'
            }
            autoFocus
            maxLength={MAX_COMMENT_LENGTH}
            multiline
            onChangeText={replyTarget ? setReplyDraft : setDraft}
            placeholder={
              replyTarget ? `回复 @${replyTarget.nickname}…` : '说点什么…'
            }
            placeholderTextColor={theme.colors.textMuted}
            style={[styles.replyBarInput, { color: theme.colors.text }]}
            value={replyTarget ? replyDraft : draft}
          />
          <View style={styles.replyBarActions}>
            <AppButton
              label="取消"
              onPress={() => {
                setReplyTarget(null);
                setComposerOpen(false);
                Keyboard.dismiss();
              }}
              variant="ghost"
            />
            <AppButton
              disabled={addComment.isPending}
              label={replyTarget ? '回复' : '发布'}
              onPress={replyTarget ? submitReply : submitComment}
            />
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

function CommentHeader({
  comment,
  isMine,
  onDelete,
  compact = false,
}: {
  comment: CommentWithAuthor;
  isMine: boolean;
  onDelete: () => void;
  compact?: boolean;
}) {
  const theme = useAppTheme();
  const size = compact ? 24 : 30;

  return (
    <View style={styles.commentHeader}>
      <View
        style={[
          styles.commentAvatar,
          {
            backgroundColor: comment.author.avatarColor,
            width: size,
            height: size,
            borderRadius: size / 2,
          },
        ]}
      >
        <Text
          style={[styles.commentAvatarText, { fontSize: compact ? 11 : 13 }]}
        >
          {comment.author.initial}
        </Text>
      </View>
      <Text
        style={[
          styles.commentName,
          { color: theme.colors.text, fontSize: compact ? 12 : 13 },
        ]}
      >
        {comment.author.nickname}
      </Text>
      <Text style={[styles.commentTime, { color: theme.colors.textMuted }]}>
        {formatDateTime(comment.createdAt)}
      </Text>
      {isMine ? (
        <Pressable
          accessibilityLabel="删除评论"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onDelete}
        >
          <Text style={[styles.deleteText, { color: theme.colors.textMuted }]}>
            删除
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CommentActions({
  label,
  onReply,
}: {
  label: string;
  onReply: () => void;
}) {
  const theme = useAppTheme();

  return (
    <View style={styles.commentActions}>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={onReply}>
        <Text style={[styles.actionText, { color: theme.colors.primary }]}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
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
    paddingBottom: 0,
  },
  bodyContent: {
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
    gap: 10,
    paddingVertical: 6,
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
  videoCover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  playCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  durationBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  durationText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  body: {
    fontSize: 15,
    lineHeight: 26,
  },
  commentSection: {
    gap: 12,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  composerTrigger: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  placeholderText: {
    fontSize: 14,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentAvatarText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  commentName: {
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
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  replies: {
    marginLeft: 14,
    marginTop: 6,
    paddingLeft: 10,
    borderLeftWidth: 2,
    gap: 10,
  },
  reply: {
    gap: 6,
  },
  contentWithReplyBar: {
    paddingBottom: 200,
  },
  replyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 8,
  },
  replyBarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  replyBarInput: {
    fontSize: 14,
    minHeight: 52,
    maxHeight: 120,
    textAlignVertical: 'top',
  },
  replyBarActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  replyComposer: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 8,
    marginTop: 4,
  },
  replyInput: {
    fontSize: 13,
    minHeight: 44,
    textAlignVertical: 'top',
  },
  replyButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  cover: {
    width: '100%',
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  coverBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  actionBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  actionItem: {
    alignItems: 'center',
    gap: 3,
    minWidth: 72,
  },
  actionLabel: {
    fontSize: 11,
  },
});
