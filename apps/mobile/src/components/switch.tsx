import { Switch as RNSwitch, type SwitchProps as RNSwitchProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { toggleHaptic } from '@/lib/haptics';

type SwitchProps = Omit<RNSwitchProps, 'trackColor' | 'thumbColor' | 'ios_backgroundColor'>;

export function Switch({ onValueChange, ...props }: SwitchProps) {
  const theme = useTheme();

  return (
    <RNSwitch
      trackColor={{ false: theme.border, true: theme.brand }}
      thumbColor={theme.brandText}
      ios_backgroundColor={theme.border}
      onValueChange={
        onValueChange
          ? (value) => {
              toggleHaptic();
              onValueChange(value);
            }
          : undefined
      }
      {...props}
    />
  );
}
