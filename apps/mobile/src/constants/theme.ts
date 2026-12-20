import { Platform } from 'react-native';

import { AvatarSize } from '@eparadar/theme/avatar';
import { Colors } from '@eparadar/theme/colors';
import { Overlay, Shadow } from '@eparadar/theme/elevation';
import { FontFamilies } from '@eparadar/theme/fonts';
import { MapControl } from '@eparadar/theme/map';
import { Radius } from '@eparadar/theme/radius';
import { Spacing } from '@eparadar/theme/spacing';
import { Typography } from '@eparadar/theme/typography';

export { AvatarSize, Colors, MapControl, Overlay, Radius, Shadow, Spacing, Typography };

export const Pressed = {
  control: { opacity: 0.85, transform: [{ scale: 0.96 }] },
  content: { opacity: 0.8 },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = {
  inter: FontFamilies.inter,
  mono: Platform.select({
    ios: 'Menlo',
    web: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    default: 'monospace',
  }),
} as const;
