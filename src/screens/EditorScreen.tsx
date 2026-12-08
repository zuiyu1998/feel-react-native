import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { usePublishArticle } from '../api/articles';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function EditorScreen({ navigation }: RootStackScreenProps<'Editor'>) {
  const theme = useAppTheme();
  const publish = usePublishArticle();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handlePublish = () => {
    if (!title.trim() || !body.trim()) {
      setError('标题和正文都不能为空');
      return;
    }
    setError(null);
    publish.mutate(
      { title, body },
      {
        onSuccess: article =>
          navigation.replace('ArticleDetail', { articleId: article.id }),
      },
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <TextInput
          placeholder="标题"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.titleInput,
            { color: theme.colors.text, borderColor: theme.colors.border },
          ]}
          value={title}
          onChangeText={setTitle}
        />
        <TextInput
          multiline
          placeholder="写点什么……三句话的笔记也算一篇（发布不产徽章，数据达标后才会派发）"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.bodyInput,
            { color: theme.colors.text, borderColor: theme.colors.border },
          ]}
          textAlignVertical="top"
          value={body}
          onChangeText={setBody}
        />

        {error ? (
          <Text style={[styles.error, { color: theme.colors.danger }]}>
            {error}
          </Text>
        ) : null}

        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          发布后进入「#跑步」社区；阅读与收藏达标时，系统会在 T+1 派发徽章。
        </Text>

        <View style={styles.actions}>
          <AppButton
            disabled={publish.isPending}
            label={publish.isPending ? '发布中…' : '发布'}
            onPress={handlePublish}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 14,
  },
  titleInput: {
    fontSize: 20,
    fontWeight: '700',
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  bodyInput: {
    minHeight: 220,
    fontSize: 15,
    lineHeight: 24,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  error: {
    fontSize: 13,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
  actions: {
    marginTop: 4,
  },
});
