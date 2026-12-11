import type { ReactNode } from 'react';
import { Image, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { t } from '@/i18n';
import { IconButton } from '@/components/icon-button';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ImageViewer({
  uri,
  label = 'Bild',
  onClose,
  actions,
}: {
  uri: string | null;
  label?: string;
  onClose: () => void;
  actions?: ReactNode;
}) {
  const theme = useTheme();

  return (
    <Modal visible={!!uri} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.scrim }]}>
        {uri ? (
          <Image
            source={{ uri }}
            resizeMode="contain"
            accessibilityLabel={label}
            style={styles.image}
          />
        ) : null}
        <SafeAreaView style={styles.close} edges={['top']} pointerEvents="box-none">
          <View style={styles.buttons}>
            {actions}
            <IconButton
              icon="close"
              accessibilityLabel={t('imageViewer.close')}
              onPress={onClose}
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  close: { position: 'absolute', top: 0, right: Spacing.three },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
