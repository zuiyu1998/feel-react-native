import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useAskQuestion } from '../api/questions';
import { useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function AskQuestionScreen({
  navigation,
}: RootStackScreenProps<'AskQuestion'>) {
  const theme = useAppTheme();
  const session = useSession();
  const askQuestion = useAskQuestion();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  if (session.isPending) {
    return (
      <Screen>
        <StateView loading title="正在读取登录状态…" />
      </Screen>
    );
  }

  if (!session.data?.signedIn) {
    return (
      <Screen>
        <StateView
          actionLabel="去登录"
          description="登录后才能提问。"
          icon="help-circle-outline"
          onAction={() => navigation.navigate('Login')}
          title="还没有登录"
        />
      </Screen>
    );
  }

  const submit = () => {
    if (title.trim().length < 1 || title.trim().length > 100) {
      Alert.alert('无法发布', '标题需要 1–100 个字符');
      return;
    }
    if (body.trim().length === 0) {
      Alert.alert('无法发布', '请补充问题描述');
      return;
    }
    if (body.length > 20000) {
      Alert.alert('无法发布', '正文最多 20000 字');
      return;
    }

    askQuestion.mutate(
      { title: title.trim(), body: body.trim() },
      {
        onSuccess: work =>
          navigation.replace('QuestionDetail', { questionId: work.id }),
        onError: error => Alert.alert('发布失败', error.message),
      },
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          提个问题
        </Text>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          标题一句话说清问题；描述可以补充你的训练背景。发布后会出现在问答列表里。
        </Text>

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          标题（1–100 字）
        </Text>
        <TextInput
          accessibilityLabel="问题标题"
          maxLength={100}
          onChangeText={setTitle}
          placeholder="例如：新手第一次跑 5 公里，配速多少合适？"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={title}
        />

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          问题描述
        </Text>
        <TextInput
          accessibilityLabel="问题描述"
          multiline
          onChangeText={setBody}
          placeholder="补充背景、已尝试的方法…"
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
            disabled={askQuestion.isPending}
            label={askQuestion.isPending ? '发布中…' : '发布问题'}
            onPress={submit}
          />
        </View>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          问题和回答都属于作品，会累积阅读、收藏与点赞数据；删除问题会同时隐藏其下回答。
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
  title: {
    fontSize: 22,
    fontWeight: '800',
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    minHeight: 160,
    textAlignVertical: 'top',
  },
  actions: {
    marginTop: 8,
  },
});
