import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { useLogin } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import type { RootStackScreenProps } from '../navigation/types';
import { useAppTheme } from '../theme/useAppTheme';

const MOCK_CODE = '123456';

export function LoginScreen({ navigation }: RootStackScreenProps<'Login'>) {
  const theme = useAppTheme();
  const login = useLogin();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');

  const submit = () => {
    if (!/^1\d{10}$/.test(phone.trim())) {
      Alert.alert('手机号格式不对', '请输入 11 位手机号。');
      return;
    }
    if (code.trim() !== MOCK_CODE) {
      Alert.alert('验证码不对', `演示环境验证码固定为 ${MOCK_CODE}。`);
      return;
    }
    login.mutate(phone.trim(), {
      onSuccess: () => {
        if (navigation.canGoBack()) {
          navigation.goBack();
        } else {
          navigation.navigate('Tabs', { screen: 'Community' });
        }
      },
      onError: (error: Error) => Alert.alert('登录失败', error.message),
    });
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          登录 feel
        </Text>
        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          手机号必填；不提供密码登录。演示环境验证码固定为 {MOCK_CODE}；Mock
          演示账号 13800138000，真实后端种子账号
          13800000001。未注册的手机号请先注册。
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
          placeholder={MOCK_CODE}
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

        <AppButton disabled={login.isPending} label="登录" onPress={submit} />

        <AppButton
          label="没有账号？去注册"
          onPress={() => navigation.navigate('Register')}
          variant="ghost"
        />

        <AppButton
          label="先随便看看（游客）"
          onPress={() => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('Tabs', { screen: 'Community' });
            }
          }}
          variant="ghost"
        />

        <Text style={[styles.hint, { color: theme.colors.textMuted }]}>
          游客可以浏览社区、文章与第一印象；创作、反馈、收藏、连接需要登录。
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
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
});
