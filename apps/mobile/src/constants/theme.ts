import { Platform } from 'react-native';

import { Colors } from '@eparadar/theme/colors';
import { Overlay, Shadow } from '@eparadar/theme/elevation';
import { FontFamilies } from '@eparadar/theme/fonts';
import { Radius } from '@eparadar/theme/radius';
import { Spacing } from '@eparadar/theme/spacing';
import { Typography } from '@eparadar/theme/typography';

export { Colors, Overlay, Radius, Shadow, Spacing, Typography };

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = {
  inter: FontFamilies.inter,
  mono: Platform.select({
    ios: 'Menlo',
    web: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    default: 'monospace',
  }),
} as const;
