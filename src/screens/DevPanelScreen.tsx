import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useMyWorks } from '../api/articles';
import { useAdvanceDay, useMyBadges, useSimulateReads } from '../api/dev';
import { useCommunityMembers, useResetMockData } from '../api/impressions';
import { useSession, useSwitchUser } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { User } from '../mock/types';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function DevPanelScreen({
  navigation,
}: RootStackScreenProps<'DevPanel'>) {
  const theme = useAppTheme();
  const session = useSession();
  const members = useCommunityMembers();
  const switchUser = useSwitchUser();
  const mine = useMyWorks('published');
  const myBadges = useMyBadges();
  const simulate = useSimulateReads();
  const advance = useAdvanceDay();
  const reset = useResetMockData();
  const [message, setMessage] = useState<string | null>(null);

  const currentUser = session.data?.user ?? null;
  const switchableUsers: User[] = [
    ...(currentUser ? [currentUser] : []),
    ...(members.data ?? [])
      .map(item => item.user)
      .filter(user => user.id !== currentUser?.id),
  ];

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View
          style={[
            styles.warning,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.warning,
            },
          ]}
        >
          <Text style={[styles.warningText, { color: theme.colors.warning }]}>
            ⚠️ 演示数据 · 仅开发使用
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
          切换账号（当前：{currentUser?.nickname ?? '未登录'}）
        </Text>

        {switchableUsers.map(user => {
          const isCurrent = user.id === currentUser?.id;

          return (
            <View
              key={user.id}
              style={[
                styles.switchRow,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.articleText}>
                <Text
                  style={[styles.articleTitle, { color: theme.colors.text }]}
                >
                  {user.nickname}
                  {isCurrent ? '（当前）' : ''}
                </Text>
                <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
                  {user.id} · 徽章与反馈按该账号计算
                </Text>
              </View>
              <AppButton
                disabled={isCurrent || switchUser.isPending}
                label={isCurrent ? '当前' : '切换'}
                onPress={() =>
                  switchUser.mutate(user.id, {
                    onSuccess: () => setMessage(`已切换为 ${user.nickname}`),
                  })
                }
                variant="ghost"
              />
            </View>
          );
        })}

        <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
          我的文章
        </Text>

        {mine.isPending ? <StateView loading title="加载中…" /> : null}
        {mine.isError ? (
          <StateView
            actionLabel="重试"
            onAction={() => mine.refetch()}
            title="加载失败"
          />
        ) : null}

        {mine.data?.map(article => (
          <View
            key={article.id}
            style={[
              styles.articleRow,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[styles.articleTitle, { color: theme.colors.text }]}
            >
              {article.title}
            </Text>
            <View style={styles.actions}>
              <AppButton
                label="+5 阅读"
                onPress={() =>
                  simulate.mutate(
                    { articleId: article.id, count: 5 },
                    {
                      onSuccess: result =>
                        setMessage(
                          `「${article.title}」去重阅读变为 ${result.uniqueViews}`,
                        ),
                    },
                  )
                }
                variant="ghost"
              />
              <AppButton
                label="+20 阅读"
                onPress={() =>
                  simulate.mutate(
                    { articleId: article.id, count: 20 },
                    {
                      onSuccess: result =>
                        setMessage(
                          `「${article.title}」去重阅读变为 ${result.uniqueViews}`,
                        ),
                    },
                  )
                }
                variant="ghost"
              />
              <AppButton
                label="打开"
                onPress={() =>
                  navigation.navigate('ArticleDetail', {
                    articleId: article.id,
                  })
                }
                variant="ghost"
              />
            </View>
          </View>
        ))}

        <AppButton
          disabled={advance.isPending}
          icon="calendar-outline"
          label="推进 1 天（T+1 派发）"
          onPress={() =>
            advance.mutate(undefined, {
              onSuccess: result =>
                setMessage(
                  result.granted > 0
                    ? `本次派发 ${result.granted} 枚徽章`
                    : '本次没有新的达标徽章',
                ),
            })
          }
        />

        {message ? (
          <Text style={[styles.message, { color: theme.colors.text }]}>
            {message}
          </Text>
        ) : null}

        <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
          我的徽章（{myBadges.data?.length ?? 0} 枚）
        </Text>
        {myBadges.data?.map(badge => (
          <View
            key={badge.grantId}
            style={[
              styles.articleRow,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.articleTitle, { color: theme.colors.text }]}>
              {badge.name} · 影响力 {badge.influence}
            </Text>
            <View style={styles.actions}>
              <AppButton
                label="查看徽章"
                onPress={() =>
                  navigation.navigate('BadgeDetail', {
                    grantId: badge.grantId,
                  })
                }
                variant="ghost"
              />
              <AppButton
                label="证据文章"
                onPress={() =>
                  navigation.navigate('ArticleDetail', {
                    articleId: badge.articleId,
                  })
                }
                variant="ghost"
              />
            </View>
          </View>
        ))}
        {myBadges.data?.length === 0 ? (
          <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
            还没有徽章：给文章模拟 ≥ 5 次阅读后推进 1 天试试。
          </Text>
        ) : null}

        <AppButton
          disabled={reset.isPending}
          label="重置全部演示数据"
          onPress={() =>
            reset.mutate(undefined, {
              onSuccess: () => setMessage('已恢复种子数据'),
            })
          }
          variant="danger"
        />

        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          普通浏览不会派发徽章；只有「推进 1 天」会按 T+1 口径扫描规则。
          徽章墙与详情页会在下次进入时刷新。
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 14,
  },
  warning: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  warningText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  articleRow: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  articleText: {
    flex: 1,
    gap: 4,
  },
  articleTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  message: {
    fontSize: 13,
    lineHeight: 20,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
});
