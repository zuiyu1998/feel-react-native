import type { PropsWithChildren } from 'react';
import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import { testBackendConnection } from '../api/http';
import { useResetMockData } from '../api/impressions';
import { useDeleteAccount, useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import type { RootStackScreenProps } from '../navigation/types';
import { DEFAULT_API_BASE_URL, useSettingsStore } from '../state/settingsStore';
import type { BackendMode, ThemeMode } from '../state/settingsStore';
import { useAppTheme } from '../theme/useAppTheme';

const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: '跟随系统', value: 'system' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
];

export function SettingsScreen({
  navigation,
}: RootStackScreenProps<'Settings'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  const themeMode = useSettingsStore(state => state.themeMode);
  const setThemeMode = useSettingsStore(state => state.setThemeMode);
  const notificationsEnabled = useSettingsStore(
    state => state.notificationsEnabled,
  );
  const setNotificationsEnabled = useSettingsStore(
    state => state.setNotificationsEnabled,
  );

  const resetMockData = useResetMockData();
  const session = useSession();
  const deleteAccount = useDeleteAccount();
  const queryClient = useQueryClient();
  const backendMode = useSettingsStore(state => state.backendMode);
  const apiBaseUrl = useSettingsStore(state => state.apiBaseUrl);
  const setBackendMode = useSettingsStore(state => state.setBackendMode);
  const setApiBaseUrl = useSettingsStore(state => state.setApiBaseUrl);
  const [urlDraft, setUrlDraft] = useState(apiBaseUrl);
  const [testing, setTesting] = useState(false);

  const switchBackend = (mode: BackendMode) => {
    if (mode === backendMode) {
      return;
    }
    setBackendMode(mode);
    queryClient.clear();
  };

  const saveBaseUrl = () => {
    const next = urlDraft.trim();
    if (!/^https?:\/\//.test(next)) {
      Alert.alert('地址无效', '后端地址需以 http:// 或 https:// 开头。');
      return;
    }
    setApiBaseUrl(next);
    queryClient.clear();
    Alert.alert('已保存', `后端地址已设为 ${next}`);
  };

  const resetBaseUrl = () => {
    setUrlDraft(DEFAULT_API_BASE_URL);
    setApiBaseUrl(DEFAULT_API_BASE_URL);
    queryClient.clear();
    Alert.alert('已恢复默认', `后端地址已恢复为 ${DEFAULT_API_BASE_URL}`);
  };

  const testConnection = async () => {
    setTesting(true);
    const result = await testBackendConnection(urlDraft.trim());
    setTesting(false);
    Alert.alert(result.ok ? '连接成功' : '连接失败', result.message);
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      '注销账号',
      '注销后资料会匿名化、作品全部隐藏，且无法恢复。手机号可重新注册。',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '继续',
          style: 'destructive',
          onPress: () => {
            Alert.alert('再次确认', '确定要注销当前账号吗？', [
              { text: '取消', style: 'cancel' },
              {
                text: '确认注销',
                style: 'destructive',
                onPress: () => {
                  deleteAccount.mutate(undefined, {
                    onSuccess: () => {
                      navigation.reset({
                        index: 0,
                        routes: [
                          { name: 'Tabs', params: { screen: 'Profile' } },
                        ],
                      });
                    },
                    onError: (error: Error) =>
                      Alert.alert('注销失败', error.message),
                  });
                },
              },
            ]);
          },
        },
      ],
    );
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Section title="账号">
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                {session.data?.user?.nickname ?? '未登录'}
              </Text>
              <Text style={[styles.rowHint, { color: theme.colors.textMuted }]}>
                {session.data?.signedIn
                  ? '已登录 · 退出登录在「我的」页底部'
                  : '游客态：只能浏览，写操作需要登录'}
              </Text>
            </View>
            {session.data?.signedIn ? null : (
              <AppButton
                label="登录"
                onPress={() => navigation.navigate('Login')}
              />
            )}
          </View>
        </Section>

        {session.data?.signedIn ? (
          <Section title="账号安全">
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                  修改密码
                </Text>
                <Text
                  style={[styles.rowHint, { color: theme.colors.textMuted }]}
                >
                  校验当前密码后设置新密码（8–64 位）
                </Text>
              </View>
              <AppButton
                label="修改"
                onPress={() => navigation.navigate('ChangePassword')}
                variant="ghost"
              />
            </View>
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                  注销账号
                </Text>
                <Text
                  style={[styles.rowHint, { color: theme.colors.textMuted }]}
                >
                  匿名化资料、隐藏作品；手机号可重新注册
                </Text>
              </View>
              <AppButton
                disabled={deleteAccount.isPending}
                label={deleteAccount.isPending ? '注销中…' : '注销'}
                onPress={confirmDeleteAccount}
              />
            </View>
          </Section>
        ) : null}

        <Section title="后端（数据来源）">
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                数据来源
              </Text>
              <Text style={[styles.rowHint, { color: theme.colors.textMuted }]}>
                {backendMode === 'mock'
                  ? '当前：本地 Mock（不联网，内置演示数据）'
                  : '当前：真实后端（按 docs/contracts v4.9.1 契约）'}
              </Text>
            </View>
          </View>
          <View style={styles.themeRow}>
            <View style={styles.themeOptionWrap}>
              <AppButton
                label="本地 Mock"
                onPress={() => switchBackend('mock')}
                variant={backendMode === 'mock' ? 'primary' : 'ghost'}
              />
            </View>
            <View style={styles.themeOptionWrap}>
              <AppButton
                label="真实后端"
                onPress={() => switchBackend('http')}
                variant={backendMode === 'http' ? 'primary' : 'ghost'}
              />
            </View>
          </View>
          <Text style={[styles.rowHint, { color: theme.colors.textMuted }]}>
            后端地址（含 /api/v1，模拟器用 10.0.2.2 访问宿主机）
          </Text>
          <TextInput
            accessibilityLabel="后端地址"
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={setUrlDraft}
            placeholder="http://10.0.2.2:8080/api/v1"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.input,
              {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.background,
              },
            ]}
            value={urlDraft}
          />
          <View style={styles.themeRow}>
            <View style={styles.themeOptionWrap}>
              <AppButton
                label="保存地址"
                onPress={saveBaseUrl}
                variant="ghost"
              />
            </View>
            <View style={styles.themeOptionWrap}>
              <AppButton
                label="恢复默认"
                onPress={resetBaseUrl}
                variant="ghost"
              />
            </View>
          </View>
          <View style={styles.themeRow}>
            <View style={styles.themeOptionWrap}>
              <AppButton
                disabled={testing}
                label={testing ? '测试中…' : '测试连接'}
                onPress={testConnection}
                variant="ghost"
              />
            </View>
          </View>
          <Text style={[styles.rowHint, { color: theme.colors.textMuted }]}>
            默认地址来自
            src/config.ts，可在此覆盖并持久化；切换或保存后会清空查询缓存。
          </Text>
        </Section>

        <Section title="外观">
          <View style={styles.themeRow}>
            {THEME_OPTIONS.map(option => {
              const selected = option.value === themeMode;

              return (
                <View key={option.value} style={styles.themeOptionWrap}>
                  <AppButton
                    label={option.label}
                    onPress={() => setThemeMode(option.value)}
                    variant={selected ? 'primary' : 'ghost'}
                  />
                </View>
              );
            })}
          </View>
        </Section>

        <Section title="通知">
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                推送通知
              </Text>
              <Text style={[styles.rowHint, { color: theme.colors.textMuted }]}>
                写入 AsyncStorage，重启后仍然保留
              </Text>
            </View>
            <Switch
              onValueChange={setNotificationsEnabled}
              thumbColor="#ffffff"
              trackColor={{
                false: theme.colors.border,
                true: theme.colors.primary,
              }}
              value={notificationsEnabled}
            />
          </View>
        </Section>

        <Section title="演示数据（Mock）">
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                纯本地数据
              </Text>
              <Text style={[styles.rowHint, { color: theme.colors.textMuted }]}>
                12 位玩家 · 1 个社区（跑步）· 3
                条徽章规则；重置会清空你的反馈与连接
              </Text>
            </View>
            <AppButton
              disabled={resetMockData.isPending}
              icon="refresh-outline"
              label="重置"
              onPress={() => resetMockData.mutate()}
              variant="danger"
            />
          </View>
        </Section>

        {__DEV__ ? (
          <Section title="开发">
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                  开发面板
                </Text>
                <Text
                  style={[styles.rowHint, { color: theme.colors.textMuted }]}
                >
                  模拟阅读、推进 1 天（T+1 派发）、重置数据（仅内测使用）
                </Text>
              </View>
              <AppButton
                label="打开"
                onPress={() => navigation.navigate('DevPanel')}
                variant="ghost"
              />
            </View>
          </Section>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  const theme = useAppTheme();

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.colors.textMuted }]}>
        {title}
      </Text>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.card,
            borderColor: theme.colors.border,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    gap: 20,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  themeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeOptionWrap: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowText: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowHint: {
    fontSize: 12,
    lineHeight: 18,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
});
