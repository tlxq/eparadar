import { Children, Fragment, type ReactNode } from 'react';
import type { IconName } from '@eparadar/icons';
import { Icon } from '@/components/icon';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loader } from '@/components/loader';
import { Skeleton } from '@/components/skeleton';
import { Switch } from '@/components/switch';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function SettingsGroup({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const rows = Children.toArray(children);
  return (
    <View style={[styles.group, { backgroundColor: theme.backgroundElement }]}>
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index > 0 ? (
            <View style={[styles.separator, { backgroundColor: theme.separator }]} />
          ) : null}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

type SwitchRowProps = {
  title: string;
  hint: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  loading?: boolean;
  busyHint?: string;
  disabled?: boolean;
  dimmed?: boolean;
  testID?: string;
};

export function SwitchRow({
  title,
  hint,
  value,
  onValueChange,
  loading,
  busyHint,
  disabled,
  dimmed,
  testID,
}: SwitchRowProps) {
  const theme = useTheme();

  return (
    <View style={[styles.row, dimmed && !loading && styles.rowDisabled]}>
      <View style={styles.rowText}>
        <ThemedText type="headline">{title}</ThemedText>
        {busyHint ? (
          <View style={styles.busyHint}>
            <Loader color={theme.textSecondary} />
            <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
              {busyHint}
            </ThemedText>
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        )}
      </View>
      {loading ? (
        <Skeleton width={52} height={32} radius={Radius.pill} />
      ) : (
        <Switch
          testID={testID}
          accessibilityLabel={title}
          accessibilityState={busyHint ? { busy: true } : undefined}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
        />
      )}
    </View>
  );
}

export function PickerRow({
  title,
  dimmed,
  children,
}: {
  title: string;
  dimmed?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={[styles.pickerRow, dimmed && styles.rowDisabled]}>
      <ThemedText type="headline">{title}</ThemedText>
      {children}
    </View>
  );
}

type LinkRowProps = {
  label: string;
  icon: IconName;
  onPress: () => void;
  role?: 'link' | 'button';
  danger?: boolean;
  chevron?: boolean;
  busy?: boolean;
  value?: string;
  testID?: string;
};

export function LinkRow({
  label,
  icon,
  onPress,
  role = 'link',
  danger,
  chevron,
  busy,
  value,
  testID,
}: LinkRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={value ? `${label} ${value}` : label}
      accessibilityState={busy ? { busy } : undefined}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.linkRow,
        pressed && { backgroundColor: theme.backgroundSelected },
      ]}
    >
      <Icon name={icon} size={24} color={danger ? theme.danger : theme.brandOnSurface} />
      <ThemedText type="headline" themeColor={danger ? 'danger' : undefined} style={styles.rowText}>
        {label}
      </ThemedText>
      {value ? (
        <ThemedText type="small" themeColor="textSecondary">
          {value}
        </ThemedText>
      ) : null}
      {chevron ? <Icon name="caret-right" size={20} color={theme.textSecondary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: Radius.lg, overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: Spacing.three },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  rowText: { flex: 1, gap: Spacing.half },
  busyHint: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  rowDisabled: { opacity: 0.55 },
  pickerRow: { gap: Spacing.two, padding: Spacing.three },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 52,
    paddingHorizontal: Spacing.three,
  },
});
