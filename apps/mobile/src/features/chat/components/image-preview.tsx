import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Composer } from '@/components/composer';
import { Photo } from '@/components/photo';
import { IconButton } from '@/components/icon-button';
import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { MAX_MESSAGE_LENGTH } from '@/features/chat/api';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ImagePreviewProps = {
  uri: string | null;
  onCancel: () => void;
  onSend: (caption: string) => void;
};

export function ImagePreview({ uri, onCancel, onSend }: ImagePreviewProps) {
  const theme = useTheme();
  const [caption, setCaption] = useState('');

  return (
    <Modal visible={!!uri} animationType="slide" onRequestClose={onCancel}>
      <View style={[styles.container, { backgroundColor: theme.scrim }]}>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <View style={styles.top}>
            <IconButton icon="x" accessibilityLabel={t('common.cancel')} onPress={onCancel} />
          </View>
          <KeyboardAvoider style={styles.container}>
            <View style={styles.imageWrap}>
              {uri ? (
                <Photo
                  url={uri}
                  style={styles.image}
                  contentFit="contain"
                  accessibilityLabel={t('imagePreview.label')}
                />
              ) : null}
            </View>
            <View style={{ backgroundColor: theme.background }}>
              <Composer
                value={caption}
                onChangeText={setCaption}
                onSend={() => {
                  onSend(caption.trim());
                  setCaption('');
                }}
                placeholder={t('imagePreview.placeholder')}
                inputLabel={t('imagePreview.caption')}
                sendLabel={t('words.send')}
                maxLength={MAX_MESSAGE_LENGTH}
              />
            </View>
          </KeyboardAvoider>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'flex-end', padding: Spacing.three },
  imageWrap: { flex: 1, paddingHorizontal: Spacing.three },
  image: { width: '100%', height: '100%' },
});
