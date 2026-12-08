import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useCommunityMembers } from '../api/impressions';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { CommunityMember } from '../mock/types';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function CommunityScreen({ navigation }: TabScreenProps<'Community'>) {
  const theme = useAppTheme();
  const membersQuery = useCommunityMembers();

  if (membersQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在加载社区成员…" />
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
              成员 {members.length} 位 · 点成员查看 TA 的第一印象
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('Editor')}
              style={[
                styles.writeButton,
                { backgroundColor: theme.colors.primary },
              ]}
            >
              <Icon
                color={theme.colors.primaryContrast}
                name="create-outline"
                size={16}
              />
              <Text
                style={[
                  styles.writeText,
                  { color: theme.colors.primaryContrast },
                ]}
              >
                写文章
              </Text>
            </Pressable>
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

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    gap: 4,
    marginBottom: 12,
  },
  community: {
    fontSize: 20,
    fontWeight: '700',
  },
  hint: {
    fontSize: 12,
  },
  writeButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  writeText: {
    fontSize: 13,
    fontWeight: '600',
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
