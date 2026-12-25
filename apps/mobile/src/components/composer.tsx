import { type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { CharacterCount } from '@/components/text-field';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PICTURE_RUN } from '@/lib/app-env';

type ComposerProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  placeholder: string;
  inputLabel: string;
  sendLabel: string;
  maxLength: number;
  sendDisabled?: boolean;
  leading?: ReactNode;
  above?: ReactNode;
  ref?: ComponentProps<typeof TextInput>['ref'];
};

export function Composer({
  value,
  onChangeText,
  onSend,
  placeholder,
  inputLabel,
  sendLabel,
  maxLength,
  sendDisabled,
  leading,
  above,
  ref,
}: ComposerProps) {
  const theme = useTheme();

  return (
    <View>
      {above}
      <CharacterCount length={value.length} max={maxLength} style={styles.count} />
      <View style={styles.row}>
        {leading}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={inputLabel}
          maxLength={maxLength}
          caretHidden={PICTURE_RUN}
          multiline
          style={[styles.input, { backgroundColor: theme.backgroundElement, color: theme.text }]}
        />
        <IconButton
          icon="arrow-up"
          variant="brand"
          size={44}
          accessibilityLabel={sendLabel}
          onPress={onSend}
          disabled={sendDisabled}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  count: { paddingHorizontal: Spacing.four, paddingTop: Spacing.one },
  row: {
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
