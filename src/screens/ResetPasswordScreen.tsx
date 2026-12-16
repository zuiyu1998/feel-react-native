import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { useResetPassword } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function ResetPasswordScreen({
  navigation,
}: RootStackScreenProps<'ResetPassword'>) {
  const theme = useAppTheme();
  const resetPassword = useResetPassword();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const submit = () => {
    if (!/^1\d{10}$/.test(phone.trim())) {
      Alert.alert('无法重置', '请输入 11 位手机号');
      return;
    }
    if (code.trim().length === 0) {
      Alert.alert('无法重置', '请输入验证码');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 64) {
      Alert.alert('无法重置', '新密码需要 8–64 个字符');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('无法重置', '两次输入的新密码不一致');
      return;
    }

    resetPassword.mutate(
      { phone: phone.trim(), code: code.trim(), newPassword },
      {
        onSuccess: () => {
          Alert.alert('密码已重置', '请使用新密码登录', [
            {
              text: '去登录',
              onPress: () => {
                if (navigation.canGoBack()) {
                  navigation.goBack();
                } else {
                  navigation.replace('Login');
                }
              },
            },
          ]);
        },
        onError: error => Alert.alert('重置失败', error.message),
      },
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          重置密码
        </Text>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          输入注册手机号、验证码和新密码；重置后该账号的所有登录会话会失效。演示环境验证码固定为
          123456。
        </Text>

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          手机号
        </Text>
        <TextInput
          accessibilityLabel="手机号"
          keyboardType="phone-pad"
          maxLength={11}
          onChangeText={setPhone}
          placeholder="11 位手机号"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={phone}
        />

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          验证码
        </Text>
        <TextInput
          accessibilityLabel="验证码"
          keyboardType="number-pad"
          maxLength={6}
          onChangeText={setCode}
          placeholder="123456"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={code}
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
          disabled={resetPassword.isPending}
          label={resetPassword.isPending ? '重置中…' : '重置密码'}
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
