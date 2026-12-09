import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useBadgeDetail, useToggleBadgeHiddenFromDetail } from '../api/badges';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function BadgeDetailScreen({
  route,
  navigation,
}: RootStackScreenProps<'BadgeDetail'>) {
  const { grantId } = route.params;
  const theme = useAppTheme();
  const badgeQuery = useBadgeDetail(grantId);
  const toggleHidden = useToggleBadgeHiddenFromDetail(grantId);

  if (badgeQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在整理徽章证据…" />
      </Screen>
    );
  }

  if (badgeQuery.isError) {
    return (
      <Screen>
        <StateView
          actionIcon="refresh-outline"
          actionLabel="重试"
          description={badgeQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => badgeQuery.refetch()}
          title="加载失败"
        />
      </Screen>
    );
  }

  const { badge, rule, article, snapshot, awardedAt, isMine, hidden } =
    badgeQuery.data;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.name, { color: theme.colors.text }]}>
          {badge.name}
        </Text>
        <Text style={[styles.influence, { color: theme.colors.primary }]}>
          影响力 {badge.influence}
        </Text>
        <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
          {formatDateTime(awardedAt)} 获得 · 影响力由运营设定
          {isMine && hidden ? ' · 已隐藏' : ''}
        </Text>

        {isMine ? (
          <View style={styles.hideRow}>
            <AppButton
              disabled={toggleHidden.isPending}
              label={hidden ? '取消隐藏' : '隐藏这枚徽章'}
              onPress={() =>
                toggleHidden.mutate(!hidden, {
                  onError: (error: Error) =>
                    Alert.alert('无法修改', error.message),
                })
              }
              variant="ghost"
            />
            <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
              {hidden
                ? '已隐藏：不再出现在第一印象，可在「我的」取消隐藏。'
                : '隐藏后不再出现在第一印象；每人最多隐藏 3 枚。'}
            </Text>
          </View>
        ) : null}

        <Section title="规则">
          <Text style={[styles.text, { color: theme.colors.text }]}>
            {rule.description}
          </Text>
          <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
            {rule.dimension === 'views' ? '去重阅读' : '收藏'} ≥{' '}
            {rule.threshold}
          </Text>
        </Section>

        <Section title="达标快照（不可篡改）">
          <View style={styles.snapshotRow}>
            <SnapshotItem label="去重阅读" value={snapshot.uniqueViews} />
            <SnapshotItem label="总阅读" value={snapshot.views} />
            <SnapshotItem label="收藏" value={snapshot.savedBy} />
          </View>
        </Section>

        <Section title="证据文章">
          {article ? (
            <View style={styles.evidence}>
              <Text
                accessibilityRole="button"
                onPress={() =>
                  navigation.navigate('ArticleDetail', {
                    articleId: article.id,
                  })
                }
                style={[styles.text, { color: theme.colors.primary }]}
              >
                {article.title}
              </Text>
              <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                查看原文 ›
              </Text>
            </View>
          ) : (
            <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
              原文已删除，证据快照仍可查。
            </Text>
          )}
        </Section>
      </ScrollView>
    </Screen>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const theme = useAppTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
        {title}
      </Text>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

function SnapshotItem({ label, value }: { label: string; value: number }) {
  const theme = useAppTheme();

  return (
    <View style={styles.snapshotItem}>
      <Text style={[styles.snapshotValue, { color: theme.colors.text }]}>
        {value}
      </Text>
      <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
        {label}
      </Text>
    </View>
  );
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 14,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
  },
  influence: {
    fontSize: 14,
    fontWeight: '700',
  },
  hideRow: {
    gap: 8,
    alignItems: 'flex-start',
  },
  hint: {
    fontSize: 11,
    lineHeight: 16,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  text: {
    fontSize: 14,
    lineHeight: 22,
  },
  meta: {
    fontSize: 12,
  },
  snapshotRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  snapshotItem: {
    alignItems: 'center',
    gap: 2,
    flex: 1,
  },
  snapshotValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  evidence: {
    gap: 4,
  },
});
