import { StyleSheet, View } from 'react-native';

import { MapButton } from '@/components/map-button';
import { MapControl } from '@/constants/theme';
import { useScreenReader } from '@/hooks/use-screen-reader';
import { t } from '@/i18n';

type MapListButtonProps = {
  bottom: number;
  onPress: () => void;
};

export function MapListButton({ bottom, onPress }: MapListButtonProps) {
  const screenReader = useScreenReader();

  if (!screenReader) return null;

  return (
    <View style={[styles.position, { bottom }]} pointerEvents="box-none">
      <MapButton icon="list" accessibilityLabel={t('mapList.open')} onPress={onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  position: { position: 'absolute', left: MapControl.edge },
});
