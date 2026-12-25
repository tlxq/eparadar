import { useCallback, useState, type ReactNode, type RefObject } from 'react';
import { Modal, StyleSheet, View, type HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { PhotoOrigin, ViewerPhoto, ViewerState } from '@/components/image-viewer-types';
import { t } from '@/i18n';
import { IconButton } from '@/components/icon-button';
import { Photo } from '@/components/photo';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type { PhotoOrigin, ViewerPhoto, ViewerState };

export function useImageViewer() {
  const [state, setState] = useState<ViewerState | null>(null);
  const show = useCallback(
    (
      photos: ViewerPhoto[],
      index: number,
      _from?: RefObject<HostInstance | null>,
      _radius?: number,
    ) => setState({ photos, index, origin: null }),
    [],
  );
  const close = useCallback(() => setState(null), []);
  return { state, show, close };
}

export function ImageViewer({
  state,
  onClose,
  actions,
}: {
  state: ViewerState | null;
  onClose: () => void;
  actions?: (photo: ViewerPhoto, index: number) => ReactNode;
}) {
  const theme = useTheme();
  const photo = state?.photos[state.index];

  return (
    <Modal visible={!!photo} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.scrim }]}>
        {photo ? (
          <Photo
            url={photo.url}
            cacheKey={photo.cacheKey}
            memoryOnly={photo.memoryOnly}
            contentFit="contain"
            accessibilityLabel={photo.label}
            style={styles.image}
          />
        ) : null}
        <SafeAreaView style={styles.close} edges={['top']} pointerEvents="box-none">
          <View style={styles.buttons}>
            {photo && state ? actions?.(photo, state.index) : null}
            <IconButton
              icon="x"
              size={48}
              accessibilityLabel={t('common.close')}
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
