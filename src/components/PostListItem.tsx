import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Post } from '../api/posts';
import { useAppTheme } from '../theme/useAppTheme';
import { Icon } from './Icon';

type Props = {
  post: Post;
  isFavorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
};

export function PostListItem({
  post,
  isFavorite,
  onPress,
  onToggleFavorite,
}: Props) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Pressable
        android_ripple={{ color: theme.colors.border }}
        onPress={onPress}
        style={styles.content}
        accessibilityRole="button"
      >
        <Text
          numberOfLines={1}
          style={[styles.title, { color: theme.colors.text }]}
        >
          {post.title}
        </Text>
        <Text
          numberOfLines={2}
          style={[styles.body, { color: theme.colors.textMuted }]}
        >
          {post.body}
        </Text>
      </Pressable>

      <Pressable
        accessibilityLabel={isFavorite ? '取消收藏' : '收藏'}
        accessibilityRole="button"
        hitSlop={12}
        onPress={onToggleFavorite}
        style={styles.favoriteButton}
      >
        <Icon
          color={isFavorite ? theme.colors.warning : theme.colors.textMuted}
          name={isFavorite ? 'star' : 'star-outline'}
          size={22}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 8,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  body: {
    fontSize: 13,
    lineHeight: 18,
  },
  favoriteButton: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
});
