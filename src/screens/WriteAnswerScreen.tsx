import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useArticle } from '../api/articles';
import { useWriteAnswer } from '../api/questions';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function WriteAnswerScreen({
  route,
  navigation,
}: RootStackScreenProps<'WriteAnswer'>) {
  const theme = useAppTheme();
  const { questionId } = route.params;
  const session = useSession();
  const articleQuery = useArticle(questionId);
  const writeAnswer = useWriteAnswer(questionId);
  const [body, setBody] = useState('');

  if (session.isPending || articleQuery.isPending) {
    return (
      <Screen>
        <StateView loading title="正在打开问题…" />
      </Screen>
    );
  }

  if (!session.data?.signedIn) {
    return (
      <Screen>
        <StateView
          actionLabel="去登录"
          description="登录后才能写回答。"
          icon="create-outline"
          onAction={() => navigation.navigate('Login')}
          title="还没有登录"
        />
      </Screen>
    );
  }

  if (articleQuery.isError) {
    return (
      <Screen>
        <StateView
          actionLabel="重试"
          onAction={() => articleQuery.refetch()}
          title="问题加载失败"
        />
      </Screen>
    );
  }

  const question = articleQuery.data.article;
  const answerTitle = `回答：${question.title}`.slice(0, 100);

  const submit = () => {
    if (body.trim().length === 0) {
      Alert.alert('无法发布', '回答内容不能为空');
      return;
    }
    if (body.length > 20000) {
      Alert.alert('无法发布', '正文最多 20000 字');
      return;
    }

    writeAnswer.mutate(
      { body: body.trim(), title: answerTitle },
      {
        onSuccess: () => navigation.goBack(),
        onError: error => Alert.alert('发布失败', error.message),
      },
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View
          style={[
            styles.questionCard,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text
            style={[styles.questionLabel, { color: theme.colors.textMuted }]}
          >
            正在回答问题
          </Text>
          <Text style={[styles.questionTitle, { color: theme.colors.text }]}>
            {question.title}
          </Text>
        </View>

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          你的回答
        </Text>
        <TextInput
          accessibilityLabel="回答内容"
          multiline
          onChangeText={setBody}
          placeholder="分享你的经验或建议…"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.textarea,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={body}
        />

        <View style={styles.actions}>
          <AppButton
            disabled={writeAnswer.isPending}
            label={writeAnswer.isPending ? '发布中…' : '发布回答'}
            onPress={submit}
          />
        </View>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          回答会以「{answerTitle}」为标题发布为作品，可在问题页查看。
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 10,
  },
  questionCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  questionLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  questionTitle: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 6,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    minHeight: 200,
    textAlignVertical: 'top',
  },
  actions: {
    marginTop: 8,
  },
  hint: {
    fontSize: 11,
    lineHeight: 17,
  },
});
