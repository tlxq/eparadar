import { Children, Fragment, type ReactNode } from 'react';
import type { IconName } from '@eparadar/icons';
import { Icon } from '@/components/icon';
import { StyleSheet, View } from 'react-native';

import { Loader } from '@/components/loader';
import { Skeleton } from '@/components/skeleton';
import { Switch } from '@/components/switch';
import { Tappable } from '@/components/tappable';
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

type LinkRowProps = {
  label: string;
  icon: IconName;
  onPress: () => void;
  role?: 'link' | 'button';
  danger?: boolean;
  chevron?: boolean;
  busy?: boolean;
  value?: string;
  hint?: string;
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
  hint,
  testID,
}: LinkRowProps) {
  const theme = useTheme();
  return (
    <Tappable
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={[label, hint, value].filter(Boolean).join(' ')}
      accessibilityState={busy ? { busy } : undefined}
      disabled={busy}
      onPress={onPress}
      feedback="row"
      style={styles.linkRow}
    >
      <Icon name={icon} size={24} color={danger ? theme.danger : theme.brandOnSurface} />
      {hint ? (
        <View style={styles.rowText}>
          <ThemedText type="headline" themeColor={danger ? 'danger' : undefined}>
            {label}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        </View>
      ) : (
        <ThemedText
          type="headline"
          themeColor={danger ? 'danger' : undefined}
          style={styles.rowText}
        >
          {label}
        </ThemedText>
      )}
      {value ? (
        <ThemedText type="small" themeColor="textSecondary" style={styles.linkValue}>
          {value}
        </ThemedText>
      ) : null}
      {chevron ? <Icon name="caret-right" size={20} color={theme.textSecondary} /> : null}
    </Tappable>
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
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  linkValue: { flexShrink: 1, maxWidth: '45%', textAlign: 'right' },
});
