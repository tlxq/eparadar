import { Image, StyleSheet, View } from 'react-native';

import { AvatarPalette } from '@eparadar/theme/colors';

import { ThemedText } from '@/components/themed-text';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { useTheme } from '@/hooks/use-theme';

function colorFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AvatarPalette[hash % AvatarPalette.length];
}

type AvatarProps = {
  name: string;
  size?: number;
  imageUrl?: string | null;
  avatarPath?: string | null;
};

export function Avatar({ name, size = 36, imageUrl, avatarPath }: AvatarProps) {
  const theme = useTheme();
  const { data: signedAvatar } = useSignedUrl('avatars', imageUrl ? null : avatarPath);
  const source = imageUrl ?? signedAvatar;
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  if (source) {
    return (
      <Image
        accessible
        accessibilityRole="image"
        accessibilityLabel={name}
        source={{ uri: source }}
        style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}
      />
    );
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colorFor(name.trim() || '?'),
        },
      ]}
    >
      <ThemedText
        type="smallBold"
        style={{ fontSize: size * 0.42, lineHeight: size * 0.5, color: theme.brandText }}
      >
        {initial}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
