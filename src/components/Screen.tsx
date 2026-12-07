import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useAppTheme } from '../theme/useAppTheme';

type Props = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
}>;

/** 页面级容器：统一主题背景色，避免每个屏幕重复写 backgroundColor。 */
export function Screen({ children, style }: Props) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
