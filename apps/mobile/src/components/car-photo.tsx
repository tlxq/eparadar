import { StyleSheet, View } from 'react-native';
import { Photo } from '@/components/photo';
import { Icon, nearestIconSize } from '@/components/icon';

import { useCarPhotoUrl } from '@/hooks/use-car-photo-url';
import { useTheme } from '@/hooks/use-theme';
import { storagePathFromPublicUrl } from '@/lib/storage';

type CarPhotoProps = {
  size?: number;
  imageUrl?: string | null;
  radius?: number;
};

export function CarPhoto({ size = 40, imageUrl, radius = size * 0.25 }: CarPhotoProps) {
  const theme = useTheme();
  const url = useCarPhotoUrl(imageUrl);

  if (url) {
    return (
      <Photo
        url={url}
        cacheKey={storagePathFromPublicUrl('car-photos', imageUrl ?? null)}
        style={[styles.box, { width: size, height: size, borderRadius: radius }]}
      />
    );
  }

  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: theme.backgroundSelected,
        },
      ]}
    >
      <Icon name="car-profile" size={nearestIconSize(size * 0.55)} color={theme.textSecondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
