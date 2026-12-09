import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';

type ResendButtonProps = {
  label: string;
  waiting: boolean;
  sending: boolean;
  disabled?: boolean;
  onPress: () => void;
};

export function ResendButton({ label, waiting, sending, disabled, onPress }: ResendButtonProps) {
  if (waiting) {
    return (
      <View style={styles.wait}>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {label}
        </ThemedText>
      </View>
    );
  }
  return (
    <Button label={label} variant="ghost" loading={sending} disabled={disabled} onPress={onPress} />
  );
}

const styles = StyleSheet.create({
  wait: { minHeight: 48, justifyContent: 'center' },
  center: { textAlign: 'center' },
});
