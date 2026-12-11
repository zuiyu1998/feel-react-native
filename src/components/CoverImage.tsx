import { useState } from 'react';
import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

type Props = {
  color: string;
  uri?: string | null;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/** 封面：优先加载真实图片，失败或没有 URL 时回退到色块。 */
export function CoverImage({ color, uri, style, children }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <View style={[styles.container, { backgroundColor: color }, style]}>
      {uri && !failed ? (
        <Image
          onError={() => setFailed(true)}
          resizeMode="cover"
          source={{ uri }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
