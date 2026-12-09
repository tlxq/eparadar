import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Common } from '@/constants/strings';
import { Overlay, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SheetBackdropProps = {
  onClose: () => void;
  closeLabel?: string;
};

export function SheetBackdrop({ onClose, closeLabel = Common.close }: SheetBackdropProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={closeLabel}
      style={styles.backdrop}
      onPress={onClose}
    />
  );
}

type SheetPanelProps = {
  style?: StyleProp<ViewStyle>;
  modal?: boolean;
  children: ReactNode;
};

export function SheetPanel({ style, modal = true, children }: SheetPanelProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityViewIsModal={modal}
      style={[
        styles.panel,
        style,
        {
          backgroundColor: theme.backgroundElement,
          paddingBottom: Math.max(insets.bottom, Spacing.three) + Spacing.two,
        },
      ]}
    >
      <View style={[styles.handle, { backgroundColor: theme.backgroundSelected }]} />
      {children}
    </View>
  );
}

type SheetProps = SheetBackdropProps & {
  visible: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function Sheet({ visible, onClose, closeLabel, style, children }: SheetProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <SheetBackdrop onClose={onClose} closeLabel={closeLabel} />
      <SheetPanel style={style}>{children}</SheetPanel>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: Overlay.scrim },
  panel: {
    marginTop: 'auto',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.one,
  },
  handle: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, marginBottom: Spacing.two },
});
