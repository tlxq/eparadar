import { type ComponentRef, forwardRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { CharacterCount } from '@/components/text-field';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { MAX_COMMENT_LENGTH } from '@/features/feed/api';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  sending: boolean;
};

export const CommentComposer = forwardRef<ComponentRef<typeof TextInput>, Props>(
  function CommentComposer({ value, onChangeText, onSend, sending }, ref) {
    const theme = useTheme();
    const canSend = value.trim().length > 0 && !sending;

    return (
      <View>
        <CharacterCount length={value.length} max={MAX_COMMENT_LENGTH} style={styles.count} />
        <View style={styles.composer}>
          <TextInput
            ref={ref}
            value={value}
            onChangeText={onChangeText}
            placeholder={t('comments.placeholder')}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('comments.field')}
            maxLength={MAX_COMMENT_LENGTH}
            multiline
            style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
          />
          <IconButton
            icon="arrow-up"
            variant="brand"
            size={44}
            accessibilityLabel={t('comments.send')}
            onPress={onSend}
            disabled={!canSend}
          />
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  count: { paddingHorizontal: Spacing.three },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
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
