import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import FastImage from 'react-native-fast-image';

type Props = {
  color: string;
  uri?: string | null;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/**
 * 封面：优先用 react-native-fast-image 加载真实图片（原生内存/磁盘缓存），
 * 失败或没有 URL 时回退到色块。
 */
export function CoverImage({ color, uri, style, children }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <View style={[styles.container, { backgroundColor: color }, style]}>
      {uri && !failed ? (
        <FastImage
          objectFit="cover"
          onError={() => setFailed(true)}
          source={{ uri, cache: 'immutable', priority: 'normal' }}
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
