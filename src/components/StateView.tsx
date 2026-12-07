import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AppButton } from './AppButton';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { useAppTheme } from '../theme/useAppTheme';

type Props = {
  title: string;
  description?: string;
  icon?: IconName;
  loading?: boolean;
  actionLabel?: string;
  actionIcon?: IconName;
  onAction?: () => void;
};

/** 加载中 / 出错 / 空列表 的通用占位视图。 */
export function StateView({
  title,
  description,
  icon,
  loading = false,
  actionLabel,
  actionIcon,
  onAction,
}: Props) {
  const theme = useAppTheme();

  return (
    <View style={styles.container}>
      {loading ? <ActivityIndicator color={theme.colors.primary} /> : null}
      {icon ? (
        <Icon color={theme.colors.textMuted} name={icon} size={36} />
      ) : null}
      <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
      {description ? (
        <Text style={[styles.description, { color: theme.colors.textMuted }]}>
          {description}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <AppButton icon={actionIcon} label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  description: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  action: {
    marginTop: 12,
  },
});
