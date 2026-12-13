import { useState } from 'react';
import { Image, Modal, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/icon-button';
import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { CharacterCount } from '@/components/text-field';
import { MAX_MESSAGE_LENGTH } from '@/features/chat/api';
import { t } from '@/i18n';
import { Radius, Spacing, Typography } from '@/constants/theme';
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
                <Image
                  source={{ uri }}
                  style={styles.image}
                  resizeMode="contain"
                  accessibilityLabel={t('imagePreview.label')}
                />
              ) : null}
            </View>
            <View style={{ backgroundColor: theme.background }}>
              <CharacterCount
                length={caption.length}
                max={MAX_MESSAGE_LENGTH}
                style={styles.count}
              />
              <View style={styles.composer}>
                <TextInput
                  value={caption}
                  onChangeText={setCaption}
                  placeholder={t('imagePreview.placeholder')}
                  placeholderTextColor={theme.textSecondary}
                  accessibilityLabel={t('imagePreview.caption')}
                  multiline
                  maxLength={MAX_MESSAGE_LENGTH}
                  style={[
                    styles.input,
                    { backgroundColor: theme.backgroundElement, color: theme.text },
                  ]}
                />
                <IconButton
                  icon="arrow-up"
                  variant="brand"
                  size={44}
                  accessibilityLabel={t('words.send')}
                  onPress={() => {
                    onSend(caption.trim());
                    setCaption('');
                  }}
                />
              </View>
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
  count: { paddingHorizontal: Spacing.four, paddingTop: Spacing.two },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderRadius: Radius.xxl,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
    ...Typography.input,
  },
});
