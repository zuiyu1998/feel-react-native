import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { useChangePassword, useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { StateView } from '../components/StateView';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function ChangePasswordScreen({
  navigation,
}: RootStackScreenProps<'ChangePassword'>) {
  const theme = useAppTheme();
  const session = useSession();
  const changePassword = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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
          description="登录后才能修改密码。"
          icon="lock-closed-outline"
          onAction={() => navigation.navigate('Login')}
          title="还没有登录"
        />
      </Screen>
    );
  }

  const submit = () => {
    if (currentPassword.length === 0) {
      Alert.alert('无法修改', '请输入当前密码');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 64) {
      Alert.alert('无法修改', '新密码需要 8–64 个字符');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('无法修改', '两次输入的新密码不一致');
      return;
    }

    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          Alert.alert('已修改', '密码修改成功', [
            { text: '好的', onPress: () => navigation.goBack() },
          ]);
        },
        onError: error => Alert.alert('修改失败', error.message),
      },
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          修改密码
        </Text>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          修改成功后会保留当前会话，其他设备上的登录会失效。新密码 8–64 个字符。
        </Text>

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          当前密码
        </Text>
        <TextInput
          accessibilityLabel="当前密码"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={64}
          onChangeText={setCurrentPassword}
          placeholder="当前密码"
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={currentPassword}
        />

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          新密码
        </Text>
        <TextInput
          accessibilityLabel="新密码"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={64}
          onChangeText={setNewPassword}
          placeholder="8–64 个字符"
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={newPassword}
        />

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          确认新密码
        </Text>
        <TextInput
          accessibilityLabel="确认新密码"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={64}
          onChangeText={setConfirmPassword}
          placeholder="再输入一次新密码"
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={confirmPassword}
        />

        <AppButton
          disabled={changePassword.isPending}
          label={changePassword.isPending ? '提交中…' : '确认修改'}
          onPress={submit}
        />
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
    marginBottom: 8,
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
});
