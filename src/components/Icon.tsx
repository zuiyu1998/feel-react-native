import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import type { IoniconsIconName } from '@react-native-vector-icons/ionicons/static';

/** 全项目唯一的图标名类型，新增图标集时在这里扩展即可。 */
export type IconName = IoniconsIconName;

type Props = {
  name: IconName;
  size?: number;
  color?: string;
};

/**
 * 图标统一入口。
 * - 使用 `/static` 入口：字体在打包时随原生工程一起带入，无需 Expo。
 * - 想再加图标集：`npm i @react-native-vector-icons/material-design-icons`
 *   然后在这里补充别名（Android 会自动拷贝字体，iOS 需要往 Info.plist 的
 *   UIAppFonts 里加对应的 .ttf）。
 */
export function Icon({ name, size = 20, color }: Props) {
  return <Ionicons color={color} name={name} size={size} />;
}
