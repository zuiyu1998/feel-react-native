import type { PropsWithChildren } from 'react';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { queryClient } from '../api/queryClient';
import { AppButton } from '../components/AppButton';
import { Screen } from '../components/Screen';
import { useFavoritesStore } from '../state/favoritesStore';
import { useSettingsStore } from '../state/settingsStore';
import type { ThemeMode } from '../state/settingsStore';
import { useAppTheme } from '../theme/useAppTheme';

const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: '跟随系统', value: 'system' },
  { label: '浅色', value: 'light' },
  { label: '深色', value: 'dark' },
];

export function SettingsScreen() {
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

  const favoriteIds = useFavoritesStore(state => state.favoriteIds);
  const clearFavorites = useFavoritesStore(state => state.clearFavorites);

  const [cacheMessage, setCacheMessage] = useState<string | null>(null);

  const handleClearQueryCache = () => {
    queryClient.clear();
    setCacheMessage('已清空，下次进入列表会重新请求。');
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Section title="外观">
          <View style={styles.themeRow}>
            {THEME_OPTIONS.map(option => {
              const selected = option.value === themeMode;

              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  key={option.value}
                  onPress={() => setThemeMode(option.value)}
                  style={[
                    styles.themeOption,
                    {
                      backgroundColor: selected
                        ? theme.colors.primary
                        : theme.colors.card,
                      borderColor: selected
                        ? theme.colors.primary
                        : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.themeLabel,
                      {
                        color: selected
                          ? theme.colors.primaryContrast
                          : theme.colors.text,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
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

        <Section title="收藏">
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                已收藏 {favoriteIds.length} 条
              </Text>
              <Text style={[styles.rowHint, { color: theme.colors.textMuted }]}>
                Zustand store + persist 中间件
              </Text>
            </View>
            <AppButton
              disabled={favoriteIds.length === 0}
              icon="trash-outline"
              label="清空"
              onPress={clearFavorites}
              variant="ghost"
            />
          </View>
        </Section>

        <Section title="缓存">
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.colors.text }]}>
                Query 缓存
              </Text>
              <Text style={[styles.rowHint, { color: theme.colors.textMuted }]}>
                {cacheMessage ?? '由 TanStack Query 管理，清空后重新拉取'}
              </Text>
            </View>
            <AppButton
              icon="trash-outline"
              label="清空"
              onPress={handleClearQueryCache}
              variant="danger"
            />
          </View>
        </Section>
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
  themeOption: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  themeLabel: {
    fontSize: 13,
    fontWeight: '600',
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
