import { useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useCommunities, useJoinCommunity } from '../api/communities';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { Community } from '../mock/types';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';
import { roleLabel } from './CommunityView';

export function CommunityListScreen({
  navigation,
}: RootStackScreenProps<'Communities'>) {
  const theme = useAppTheme();
  const session = useSession();
  const [keyword, setKeyword] = useState('');
  const communitiesQuery = useCommunities({
    q: keyword.trim() ? keyword.trim() : undefined,
  });
  const join = useJoinCommunity();

  const openDetail = (item: Community) =>
    navigation.navigate('CommunityDetail', { communityId: item.id });

  const handleJoin = (item: Community) => {
    if (!session.data?.signedIn) {
      Alert.alert('登录后才能加入社区', '请先登录。', [
        { text: '取消', style: 'cancel' },
        { text: '去登录', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    join.mutate(item.id, {
      onError: error => Alert.alert('加入失败', error.message),
    });
  };

  return (
    <Screen>
      <FlatList
        contentContainerStyle={styles.content}
        data={communitiesQuery.data ?? []}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          communitiesQuery.isPending ? (
            <StateView loading title="正在加载社区…" />
          ) : communitiesQuery.isError ? (
            <StateView
              actionLabel="重试"
              description={communitiesQuery.error.message}
              onAction={() => communitiesQuery.refetch()}
              title="加载失败"
            />
          ) : (
            <StateView
              description="换个关键词试试，或者创建一个新社区。"
              icon="people-outline"
              title="没有找到社区"
            />
          )
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <TextInput
              accessibilityLabel="搜索社区"
              onChangeText={setKeyword}
              placeholder="搜索社区名称"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.card,
                },
              ]}
              value={keyword}
            />
            <AppButton
              icon="add-outline"
              label="创建社区"
              onPress={() => navigation.navigate('CreateCommunity')}
            />
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => openDetail(item)}
              style={styles.cardTop}
            >
              <View
                style={[styles.avatar, { backgroundColor: item.avatarColor }]}
              >
                <Text style={styles.avatarText}>{item.name.slice(0, 1)}</Text>
              </View>
              <View style={styles.cardText}>
                <View style={styles.nameRow}>
                  <Text style={[styles.name, { color: theme.colors.text }]}>
                    {item.name}
                  </Text>
                  {item.joined ? (
                    <Text
                      style={[styles.role, { color: theme.colors.primary }]}
                    >
                      {roleLabel(item.myRole)}
                    </Text>
                  ) : null}
                </View>
                <Text
                  numberOfLines={2}
                  style={[styles.desc, { color: theme.colors.textMuted }]}
                >
                  {item.description || '暂无简介'}
                </Text>
                <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
                  {item.memberCount} 位成员 · {item.workCount} 篇作品
                </Text>
              </View>
            </Pressable>
            <View style={styles.actions}>
              <View style={styles.actionWrap}>
                <AppButton
                  label="查看"
                  onPress={() => openDetail(item)}
                  variant="ghost"
                />
              </View>
              {!item.joined ? (
                <View style={styles.actionWrap}>
                  <AppButton
                    disabled={join.isPending}
                    label={join.isPending ? '加入中…' : '加入'}
                    onPress={() => handleJoin(item)}
                  />
                </View>
              ) : null}
            </View>
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  header: {
    gap: 10,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    gap: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
  },
  cardText: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
  },
  role: {
    fontSize: 11,
    fontWeight: '700',
  },
  desc: {
    fontSize: 12,
    lineHeight: 18,
  },
  meta: {
    fontSize: 11,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionWrap: {
    flex: 1,
  },
});
