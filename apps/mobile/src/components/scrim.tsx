import { Pressable, StyleSheet } from 'react-native';

import { useBackClose } from '@/hooks/use-back-close';

type ScrimProps = {
  onClose: () => void;
  testID?: string;
};

export function Scrim({ onClose, testID }: ScrimProps) {
  useBackClose(true, onClose);
  return (
    <Pressable
      accessible={false}
      importantForAccessibility="no"
      onPress={onClose}
      style={StyleSheet.absoluteFill}
      testID={testID}
    />
  );
}
