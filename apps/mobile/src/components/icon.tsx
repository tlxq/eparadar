import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { ICONS, type IconName } from '@eparadar/icons';

export type IconSize = 16 | 20 | 24;

export function nearestIconSize(pixels: number): IconSize {
  return pixels < 18 ? 16 : pixels < 22 ? 20 : 24;
}

type IconProps = {
  name: IconName;
  size: IconSize;
  color: ColorValue;
  filled?: boolean;
  testID?: string;
};

export function Icon({ name, size, color, filled = false, testID }: IconProps) {
  const shapes = ICONS[name][filled ? 'fill' : 'regular'];

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      testID={testID}
    >
      {shapes.map((shape) => (
        <Path key={shape.d} d={shape.d} fill={color} />
      ))}
    </Svg>
  );
}
