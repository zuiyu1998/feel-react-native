import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  useAddComment,
  useArticleComments,
  useDeleteComment,
  useToggleCommentLike,
} from '../api/comments';
import { Icon } from '../components/Icon';
import { MAX_COMMENT_LENGTH } from '../mock/services';
import type { CommentWithAuthor, WorkListItem } from '../mock/types';
import { useAppTheme } from '../theme/useAppTheme';

type Props = {
  item: WorkListItem;
  currentUserId: string | null;
  onClose: () => void;
  requireLogin: (message: string) => boolean;
};

/** 回答评论独立弹出框：半屏底部弹层，展示评论线程并支持发表、回复、点赞与删除。 */
export function AnswerCommentsModal({
  item,
  currentUserId,
  onClose,
  requireLogin,
}: Props) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const commentsQuery = useArticleComments(item.id, { limit: 50 });
  const addComment = useAddComment(item.id);
  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<{
    id: string;
    nickname: string;
  } | null>(null);

  const threads = commentsQuery.data ?? [];
  const totalComments = threads.reduce(
    (sum, thread) => sum + 1 + thread.replies.length,
    0,
  );

  const startReply = (comment: CommentWithAuthor) => {
    if (!requireLogin('登录后才能回复评论。')) {
      return;
    }
    setReplyTarget({ id: comment.id, nickname: comment.author.nickname });
  };

  const submitComment = async () => {
    const body = draft.trim();
    if (body.length === 0) {
      Alert.alert('评论不能为空', '写点什么再发布吧。');
      return;
    }
    if (!requireLogin('登录后才能评论。')) {
      return;
    }
    try {
      await addComment.mutateAsync({
        body,
        parentId: replyTarget?.id ?? null,
      });
      setDraft('');
      setReplyTarget(null);
    } catch (error) {
      Alert.alert('发布失败', (error as Error).message);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable
          accessibilityLabel="关闭评论区"
          accessibilityRole="button"
          onPress={onClose}
          style={styles.backdrop}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <View
            style={[styles.handle, { backgroundColor: theme.colors.border }]}
          />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: theme.colors.text }]}>
                评论 {totalComments}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.subtitle, { color: theme.colors.textMuted }]}
              >
                回答：{item.title.replace(/^回答：/, '')}
              </Text>
            </View>
            <Pressable
              accessibilityLabel="关闭"
              accessibilityRole="button"
              onPress={onClose}
              style={styles.closeButton}
            >
              <Icon
                color={theme.colors.textMuted}
                name="close-outline"
                size={22}
              />
            </Pressable>
          </View>

          {commentsQuery.isPending ? (
            <View style={styles.center}>
              <ActivityIndicator color={theme.colors.primary} size="small" />
              <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                正在加载评论…
              </Text>
            </View>
          ) : commentsQuery.isError ? (
            <View style={styles.center}>
              <Text style={[styles.hint, { color: theme.colors.danger }]}>
                {commentsQuery.error.message}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => commentsQuery.refetch()}
              >
                <Text style={[styles.retry, { color: theme.colors.primary }]}>
                  点击重试
                </Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              contentContainerStyle={styles.listContent}
              data={threads}
              keyExtractor={thread => thread.comment.id}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={styles.center}>
                  <Icon
                    color={theme.colors.textMuted}
                    name="chatbubble-ellipses-outline"
                    size={28}
                  />
                  <Text
                    style={[styles.emptyTitle, { color: theme.colors.text }]}
                  >
                    还没有评论
                  </Text>
                  <Text
                    style={[styles.hint, { color: theme.colors.textMuted }]}
                  >
                    来写第一条吧。
                  </Text>
                </View>
              }
              renderItem={({ item: thread }) => (
                <View style={styles.thread}>
                  <CommentRow
                    comment={thread.comment}
                    currentUserId={currentUserId}
                    onReply={startReply}
                    requireLogin={requireLogin}
                  />
                  {thread.replies.map(reply => (
                    <View key={reply.id} style={styles.replyIndent}>
                      <CommentRow
                        comment={reply}
                        currentUserId={currentUserId}
                        onReply={startReply}
                        requireLogin={requireLogin}
                      />
                    </View>
                  ))}
                </View>
              )}
              showsVerticalScrollIndicator={false}
              style={styles.list}
            />
          )}

          {replyTarget ? (
            <View style={styles.replyBanner}>
              <Text
                style={[
                  styles.replyBannerText,
                  { color: theme.colors.textMuted },
                ]}
              >
                回复 @{replyTarget.nickname}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setReplyTarget(null)}
              >
                <Text
                  style={[styles.replyCancel, { color: theme.colors.danger }]}
                >
                  取消
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.composerRow}>
            <TextInput
              accessibilityLabel="写评论"
              maxLength={MAX_COMMENT_LENGTH}
              multiline
              onChangeText={setDraft}
              placeholder={
                replyTarget ? `回复 @${replyTarget.nickname}…` : '写评论…'
              }
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.composerInput,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.background,
                },
              ]}
              value={draft}
            />
            <Pressable
              accessibilityRole="button"
              disabled={addComment.isPending}
              onPress={submitComment}
              style={[
                styles.sendButton,
                {
                  backgroundColor: theme.colors.primary,
                  opacity: addComment.isPending ? 0.6 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.sendButtonText,
                  { color: theme.colors.primaryContrast },
                ]}
              >
                {addComment.isPending ? '发送中…' : '发送'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function CommentRow({
  comment,
  currentUserId,
  onReply,
  requireLogin,
}: {
  comment: CommentWithAuthor;
  currentUserId: string | null;
  onReply: (comment: CommentWithAuthor) => void;
  requireLogin: (message: string) => boolean;
}) {
  const theme = useAppTheme();
  const toggleCommentLike = useToggleCommentLike();
  const deleteComment = useDeleteComment();
  const isMine = !!currentUserId && comment.author.id === currentUserId;

  const handleLike = () => {
    if (!requireLogin('登录后才能点赞评论。')) {
      return;
    }
    toggleCommentLike.mutate(comment.id, {
      onError: error => Alert.alert('操作失败', error.message),
    });
  };

  const confirmDelete = () => {
    Alert.alert(
      '删除评论',
      comment.parentId
        ? '删除后不可恢复，确定删除这条回复吗？'
        : '删除后不可恢复，该评论下的回复也会一起删除。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () =>
            deleteComment.mutate(comment.id, {
              onError: error => Alert.alert('删除失败', error.message),
            }),
        },
      ],
    );
  };

  return (
    <View style={styles.commentItem}>
      <View style={styles.commentHeaderRow}>
        <View
          style={[
            styles.commentAvatar,
            { backgroundColor: comment.author.avatarColor },
          ]}
        >
          <Text style={styles.commentAvatarText}>{comment.author.initial}</Text>
        </View>
        <Text
          numberOfLines={1}
          style={[styles.commentAuthor, { color: theme.colors.text }]}
        >
          {comment.author.nickname}
          {comment.replyToNickname ? ` 回复 @${comment.replyToNickname}` : ''}
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={toggleCommentLike.isPending}
          onPress={handleLike}
        >
          <Text
            style={[
              styles.commentActionText,
              {
                color: comment.liked
                  ? theme.colors.danger
                  : theme.colors.primary,
              },
            ]}
          >
            {comment.liked ? '已赞' : '赞'} {comment.likes}
          </Text>
        </Pressable>
      </View>
      <Text style={[styles.commentBody, { color: theme.colors.text }]}>
        {comment.body}
      </Text>
      <View style={styles.commentActions}>
        <Pressable accessibilityRole="button" onPress={() => onReply(comment)}>
          <Text
            style={[styles.commentActionText, { color: theme.colors.primary }]}
          >
            回复
          </Text>
        </Pressable>
        {isMine ? (
          <Pressable accessibilityRole="button" onPress={confirmDelete}>
            <Text
              style={[styles.commentActionText, { color: theme.colors.danger }]}
            >
              删除
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    height: '78%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 10,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
  },
  closeButton: {
    padding: 4,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 8,
    gap: 12,
  },
  center: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 6,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
  retry: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  thread: {
    gap: 10,
  },
  replyIndent: {
    marginLeft: 28,
  },
  commentItem: {
    gap: 4,
  },
  commentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  commentAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentAvatarText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  commentAuthor: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  commentBody: {
    fontSize: 13,
    lineHeight: 19,
    paddingLeft: 30,
  },
  commentActions: {
    flexDirection: 'row',
    gap: 12,
    paddingLeft: 30,
  },
  commentActionText: {
    fontSize: 11,
    fontWeight: '600',
  },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  replyBannerText: {
    fontSize: 11,
  },
  replyCancel: {
    fontSize: 11,
    fontWeight: '600',
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  composerInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    maxHeight: 90,
  },
  sendButton: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  sendButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
