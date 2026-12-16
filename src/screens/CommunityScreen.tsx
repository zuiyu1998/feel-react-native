import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useCommunities } from '../api/communities';
import { useSession } from '../api/session';
import { useRefetchOnFocus } from '../api/useRefetchOnFocus';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import { CommunityView } from './CommunityView';
import type { TabScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

/** 社区 Tab：顶部切换社区（横向 chips），主体为 CommunityView。 */
export function CommunityScreen({ navigation }: TabScreenProps<'Community'>) {
  const theme = useAppTheme();
  const session = useSession();
  const communitiesQuery = useCommunities();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useRefetchOnFocus();

  if (communitiesQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在加载社区…" />
      </Screen>
    );
  }

  if (communitiesQuery.isError) {
    return (
      <Screen>
        <StateView
          actionLabel="重试"
          description={communitiesQuery.error.message}
          icon="cloud-offline-outline"
          onAction={() => communitiesQuery.refetch()}
          title="社区加载失败"
        />
      </Screen>
    );
  }

  const communities = communitiesQuery.data ?? [];
  const defaultId =
    session.data?.user?.communityId ?? communities[0]?.id ?? 'c-run';
  const effectiveId =
    selectedId && communities.some(item => item.id === selectedId)
      ? selectedId
      : defaultId;

  return (
    <Screen>
      <View
        style={[
          styles.top,
          {
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <ScrollView
          contentContainerStyle={styles.chips}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          {communities.map(item => {
            const active = item.id === effectiveId;
            return (
              <Pressable
                accessibilityRole="button"
                key={item.id}
                onPress={() => setSelectedId(item.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? theme.colors.primary
                      : theme.colors.card,
                    borderColor: active
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: active
                        ? theme.colors.primaryContrast
                        : theme.colors.text,
                    },
                  ]}
                >
                  {item.name}
                  {item.joined ? ' · 已加入' : ''}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Communities')}
            style={[
              styles.chip,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: theme.colors.primary }]}>
              发现 / 创建社区
            </Text>
          </Pressable>
        </ScrollView>
      </View>
      <CommunityView communityId={effectiveId} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
  },
  chips: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
