import { StyleSheet, View } from 'react-native';

import { Scrim } from '@/components/scrim';
import { MapControl, Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PopoverProps = {
  visible: boolean;
  onClose: () => void;
  top: number;
  side: 'left' | 'right';
  offset?: number;
  width: number;
  children: React.ReactNode;
  testID?: string;
};

export function Popover({
  visible,
  onClose,
  top,
  side,
  offset = MapControl.edge,
  width,
  children,
  testID,
}: PopoverProps) {
  const theme = useTheme();
  if (!visible) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Scrim onClose={onClose} />
      <View
        testID={testID}
        style={[
          styles.box,
          {
            top,
            width,
            [side]: offset,
            backgroundColor: theme.backgroundElement,
            borderColor: theme.border,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.two,
    gap: Spacing.one,
    boxShadow: Shadow.sm,
  },
});
