import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePost } from '../api/posts';
import { Icon } from '../components/Icon';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { RootStackScreenProps } from '../navigation/types';
import { useIsFavorite, useFavoritesStore } from '../state/favoritesStore';
import { useAppTheme } from '../theme/useAppTheme';

export function DetailsScreen({ route }: RootStackScreenProps<'Details'>) {
  const { id, title } = route.params;
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const postQuery = usePost(id);
  const isFavorite = useIsFavorite(id);
  const toggleFavorite = useFavoritesStore(state => state.toggleFavorite);

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {title}
        </Text>

        <View style={styles.metaRow}>
          <Text style={[styles.meta, { color: theme.colors.textMuted }]}>
            POST #{id} · USER #{postQuery.data?.userId ?? '-'}
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => toggleFavorite(id)}
            style={[
              styles.favoriteButton,
              {
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.card,
              },
            ]}
          >
            <View style={styles.favoriteContent}>
              <Icon
                color={
                  isFavorite ? theme.colors.warning : theme.colors.textMuted
                }
                name={isFavorite ? 'star' : 'star-outline'}
                size={16}
              />
              <Text
                style={[
                  styles.favoriteLabel,
                  {
                    color: isFavorite
                      ? theme.colors.warning
                      : theme.colors.textMuted,
                  },
                ]}
              >
                {isFavorite ? '已收藏' : '收藏'}
              </Text>
            </View>
          </Pressable>
        </View>

        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
        >
          {postQuery.isPending ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : null}
          {postQuery.isError ? (
            <StateView
              actionLabel="重试"
              description={postQuery.error.message}
              onAction={() => postQuery.refetch()}
              title="详情加载失败"
            />
          ) : null}
          {postQuery.data ? (
            <Text style={[styles.body, { color: theme.colors.text }]}>
              {postQuery.data.body}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  meta: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  favoriteButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  favoriteLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  favoriteContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    minHeight: 120,
    justifyContent: 'center',
  },
  body: {
    fontSize: 15,
    lineHeight: 24,
  },
});
