import type { ReactNode } from 'react';
import {
  Pressable,
  type AccessibilityRole,
  type AccessibilityState,
  type Insets,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Pressed } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TappableProps = {
  children: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessible?: boolean;
  importantForAccessibility?: 'auto' | 'yes' | 'no' | 'no-hide-descendants';
  accessibilityLabel: string | undefined;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  disabled?: boolean;
  hitSlop?: number | Insets;
  feedback?: 'content' | 'row' | 'control';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Tappable({
  children,
  onPress,
  onLongPress,
  accessible,
  importantForAccessibility,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  accessibilityState,
  disabled,
  hitSlop,
  feedback = 'content',
  style,
  testID,
}: TappableProps) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessible={accessible}
      importantForAccessibility={importantForAccessibility}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={onLongPress ? 350 : undefined}
      style={({ pressed }) => [
        style,
        pressed &&
          (feedback === 'row'
            ? { backgroundColor: theme.backgroundSelected }
            : feedback === 'control'
              ? Pressed.control
              : Pressed.content),
      ]}
    >
      {children}
    </Pressable>
  );
}
