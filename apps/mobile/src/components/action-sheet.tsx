import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { IconName } from '@eparadar/icons';
import { Icon } from '@/components/icon';
import { Pressable, StyleSheet, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export type SheetAction = {
  label: string;
  icon: IconName | ((color: string) => ReactNode);
  destructive?: boolean;
  disabled?: boolean;
  hint?: string;
  onPress: () => void;
};

type ActionSheetProps = {
  visible: boolean;
  title?: string;
  header?: ReactNode;
  actions: SheetAction[];
  onClose: () => void;
  onCancel?: () => void;
};

export function ActionSheet({
  visible,
  title,
  header,
  actions,
  onClose,
  onCancel = onClose,
}: ActionSheetProps) {
  const theme = useTheme();
  const chosen = useRef<(() => void) | null>(null);
  const [pressed, setPressed] = useState(0);

  function runChosen() {
    const action = chosen.current;
    chosen.current = null;
    action?.();
  }

  useEffect(() => {
    if (visible) runChosen();
  }, [visible]);

  useEffect(() => {
    if (pressed > 0 && visible) chosen.current = null;
  }, [pressed, visible]);

  useEffect(() => runChosen, []);

  function cancel() {
    chosen.current = null;
    onCancel();
  }

  return (
    <Sheet visible={visible} onClose={cancel} onClosed={runChosen}>
      {header}
      {title ? (
        <ThemedText type="caption" themeColor="textSecondary" style={styles.title}>
          {title}
        </ThemedText>
      ) : null}
      {actions.map((action) => {
        const color = action.disabled
          ? theme.textSecondary
          : action.destructive
            ? theme.danger
            : theme.text;
        return (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ disabled: action.disabled }}
            accessibilityHint={action.hint}
            disabled={action.disabled}
            onPress={() => {
              chosen.current = action.onPress;
              setPressed((count) => count + 1);
              onClose();
            }}
            style={({ pressed }) => [
              styles.action,
              pressed && { backgroundColor: theme.backgroundSelected },
            ]}
          >
            {typeof action.icon === 'function' ? (
              action.icon(color)
            ) : (
              <Icon name={action.icon} size={24} color={color} />
            )}
            <View style={styles.actionText}>
              <ThemedText type="headline" style={{ color }}>
                {action.label}
              </ThemedText>
              {action.hint ? (
                <ThemedText type="caption" themeColor="textSecondary">
                  {action.hint}
                </ThemedText>
              ) : null}
            </View>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        onPress={onCancel}
        style={({ pressed }) => [
          styles.cancel,
          { backgroundColor: pressed ? theme.backgroundSelected : theme.background },
        ]}
      >
        <ThemedText type="headline">{t('common.cancel')}</ThemedText>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { textAlign: 'center', paddingBottom: Spacing.two },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
  },
  actionText: { flex: 1, gap: Spacing.half },
  cancel: {
    minHeight: 52,
    marginTop: Spacing.two,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
