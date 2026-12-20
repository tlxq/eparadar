import { useEffect, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { Icon } from '@/components/icon';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { t } from '@/i18n';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PICTURE_RUN } from '@/lib/app-env';

type TextFieldProps = TextInputProps & {
  label?: string;
  error?: string | null;
  hint?: string;
  trailing?: ReactNode;
  ref?: ComponentProps<typeof TextInput>['ref'];
  nextField?: RefObject<TextInputInstance | null>;
  optional?: boolean;
  counter?: boolean;
};

const COUNT_FROM = 0.8;

export function CharacterCount({
  length,
  max,
  style,
}: {
  length: number;
  max: number;
  style?: StyleProp<TextStyle>;
}) {
  if (length < Math.ceil(max * COUNT_FROM)) return null;
  return (
    <ThemedText
      type="caption"
      themeColor={length >= max ? 'danger' : 'textSecondary'}
      accessibilityLabel={t('common.charCount', { count: length, max })}
      accessibilityLiveRegion="polite"
      style={[styles.count, style]}
    >
      {`${length}/${max}`}
    </ThemedText>
  );
}

export function TextField({
  style,
  label,
  error,
  hint,
  trailing,
  nextField,
  optional,
  counter = true,
  onSubmitEditing,
  onFocus,
  onBlur,
  ...props
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? theme.danger : focused ? theme.brandOnSurface : theme.border;
  const fullLabel = label && optional ? `${label} ${t('common.optional')}` : label;
  const count =
    counter && props.maxLength ? (
      <CharacterCount length={props.value?.length ?? 0} max={props.maxLength} />
    ) : null;

  useEffect(() => {
    if (error && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(error);
  }, [error]);

  const input = (
    <TextInput
      caretHidden={PICTURE_RUN}
      placeholderTextColor={theme.textSecondary}
      accessibilityLabel={fullLabel ?? props.accessibilityLabel ?? props.placeholder}
      accessibilityHint={error ?? hint}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      returnKeyType={nextField ? 'next' : onSubmitEditing && !props.multiline ? 'done' : undefined}
      submitBehavior={nextField ? 'submit' : undefined}
      onSubmitEditing={(event) => {
        onSubmitEditing?.(event);
        nextField?.current?.focus();
      }}
      style={[
        styles.input,
        props.multiline && styles.multiline,
        trailing ? styles.withTrailing : null,
        { backgroundColor: theme.backgroundElement, borderColor, color: theme.text },
        style,
      ]}
      {...props}
    />
  );

  const field = trailing ? (
    <View>
      {input}
      <View style={styles.trailing}>{trailing}</View>
    </View>
  ) : (
    input
  );

  if (!label && !error && !hint && !count) return field;

  return (
    <View style={styles.field}>
      {fullLabel ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {fullLabel}
        </ThemedText>
      ) : null}
      {field}
      {error || hint || count ? (
        <View style={styles.footer}>
          {error ? (
            <View style={styles.error} accessibilityLiveRegion="polite">
              <Icon name="warning-circle" size={16} color={theme.danger} />
              <ThemedText type="error" style={styles.flex}>
                {error}
              </ThemedText>
            </View>
          ) : hint ? (
            <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
              {hint}
            </ThemedText>
          ) : null}
          {count}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: Spacing.two },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
    ...Typography.input,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  withTrailing: { paddingRight: Spacing.fiveHalf + Spacing.one },
  trailing: {
    position: 'absolute',
    right: Spacing.one,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  footer: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  error: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  flex: { flex: 1 },
  count: { marginLeft: 'auto', fontVariant: ['tabular-nums'] },
});
