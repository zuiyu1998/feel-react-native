import { useEffect, useRef } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useArticle,
  useRecordArticleView,
  useToggleArticleSave,
} from '../api/articles';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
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
  const session = useSession();
  const counted = useRef(false);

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
      </ScrollView>
    </Screen>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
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
});
