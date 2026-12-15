import type { PropsWithChildren } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResetMockData } from '../api/impressions';
import { useDeleteAccount, useSession } from '../api/session';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import type { RootStackScreenProps } from '../navigation/types';
import { useSettingsStore } from '../state/settingsStore';
import type { ThemeMode } from '../state/settingsStore';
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
});
