import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { useRegister } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

export function RegisterScreen({
  navigation,
}: RootStackScreenProps<'Register'>) {
  const theme = useAppTheme();
  const register = useRegister();
  const [phone, setPhone] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const submit = () => {
    if (!/^1\d{10}$/.test(phone.trim())) {
      Alert.alert('无法注册', '请输入 11 位手机号');
      return;
    }
    if (nickname.trim().length < 2 || nickname.trim().length > 20) {
      Alert.alert('无法注册', '昵称需要 2–20 个字符');
      return;
    }
    if (password.length < 8 || password.length > 64) {
      Alert.alert('无法注册', '密码需要 8–64 个字符');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('无法注册', '两次输入的密码不一致');
      return;
    }

    register.mutate(
      { phone: phone.trim(), nickname: nickname.trim(), password },
      {
        onSuccess: () => {
          navigation.reset({
            index: 0,
            routes: [{ name: 'Tabs', params: { screen: 'Profile' } }],
          });
        },
        onError: error => Alert.alert('注册失败', error.message),
      },
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          创建新账号
        </Text>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          手机号只用于登录；昵称 2–20 字（30 天内只能修改一次）；密码 8–64
          个字符。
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
          昵称
        </Text>
        <TextInput
          accessibilityLabel="昵称"
          maxLength={20}
          onChangeText={setNickname}
          placeholder="2–20 个字符"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
            },
          ]}
          value={nickname}
        />

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          密码
        </Text>
        <TextInput
          accessibilityLabel="密码"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={64}
          onChangeText={setPassword}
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
          value={password}
        />

        <Text style={[styles.label, { color: theme.colors.textMuted }]}>
          确认密码
        </Text>
        <TextInput
          accessibilityLabel="确认密码"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={64}
          onChangeText={setConfirmPassword}
          placeholder="再输入一次密码"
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
          disabled={register.isPending}
          label={register.isPending ? '注册中…' : '注册并登录'}
          onPress={submit}
        />
        <AppButton
          label="已有账号？去登录"
          onPress={() => navigation.replace('Login')}
          variant="ghost"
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
