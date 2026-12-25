import { useState, type ReactNode, type Ref } from 'react';
import {
  Pressable,
  type LayoutChangeEvent,
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
  type AccessibilityRole,
  type AccessibilityState,
  type Insets,
  type StyleProp,
  type HostInstance,
  type ViewStyle,
} from 'react-native';

import { Pressed } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const MIN_TARGET = 48;

function slopFor(size: number) {
  return Math.max(0, Math.ceil((MIN_TARGET - size) / 2));
}

type TappableProps = {
  ref?: Ref<HostInstance>;
  children: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessible?: boolean;
  importantForAccessibility?: 'auto' | 'yes' | 'no' | 'no-hide-descendants';
  accessibilityLabel: string | undefined;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
  disabled?: boolean;
  hitSlop?: number | Insets;
  feedback?: 'content' | 'row' | 'control';
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Tappable({
  ref,
  children,
  onPress,
  onLongPress,
  accessible,
  importantForAccessibility,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  accessibilityState,
  accessibilityActions,
  onAccessibilityAction,
  disabled,
  hitSlop,
  feedback = 'content',
  style,
  testID,
}: TappableProps) {
  const theme = useTheme();
  const [measured, setMeasured] = useState<Insets | undefined>();
  const onLayout = (event: LayoutChangeEvent) => {
    if (hitSlop !== undefined) return;
    const { width, height } = event.nativeEvent.layout;
    const next = {
      left: slopFor(width),
      right: slopFor(width),
      top: slopFor(height),
      bottom: slopFor(height),
    };
    setMeasured((prev) => (prev && prev.left === next.left && prev.top === next.top ? prev : next));
  };
  return (
    <Pressable
      ref={ref}
      testID={testID}
      accessible={accessible}
      importantForAccessibility={importantForAccessibility}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={accessibilityState}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      disabled={disabled}
      hitSlop={hitSlop ?? measured}
      onLayout={onLayout}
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
