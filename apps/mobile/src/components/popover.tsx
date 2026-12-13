import { StyleSheet, View } from 'react-native';

import { Scrim } from '@/components/scrim';
import { MapControl, Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PopoverProps = {
  visible: boolean;
  onClose: () => void;
  top?: number;
  above?: number;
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
  above,
  side,
  offset = MapControl.edge,
  width,
  children,
  testID,
}: PopoverProps) {
  const theme = useTheme();
  if (!visible) return null;
  const box = (
    <View
      testID={testID}
      style={[
        styles.box,
        above === undefined && { position: 'absolute', top, [side]: offset },
        { width, backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}
    >
      {children}
    </View>
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Scrim onClose={onClose} />
      {above === undefined ? (
        box
      ) : (
        <View
          pointerEvents="box-none"
          style={[styles.above, { height: above, width, [side]: offset }]}
        >
          {box}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  above: { position: 'absolute', top: 0, justifyContent: 'flex-end' },
  box: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.two,
    gap: Spacing.one,
    boxShadow: Shadow.sm,
  },
});
