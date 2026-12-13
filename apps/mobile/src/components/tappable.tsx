import type { ReactNode } from 'react';
import {
  Pressable,
  type AccessibilityRole,
  type AccessibilityState,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Pressed } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TappableProps = {
  children: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel: string | undefined;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  disabled?: boolean;
  feedback?: 'content' | 'row';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Tappable({
  children,
  onPress,
  onLongPress,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  accessibilityState,
  disabled,
  feedback = 'content',
  style,
  testID,
}: TappableProps) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={onLongPress ? 350 : undefined}
      style={({ pressed }) => [
        style,
        pressed &&
          (feedback === 'row' ? { backgroundColor: theme.backgroundSelected } : Pressed.content),
      ]}
    >
      {children}
    </Pressable>
  );
}
