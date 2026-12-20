import { Image, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { AvatarInk } from '@eparadar/theme/colors';
import { avatarFill, avatarInitial } from '@/lib/avatar-look';
import { IMAGE_FADE_MS } from '@/lib/app-env';

type AvatarProps = {
  name: string;
  size?: number;
  imageUrl?: string | null;
  avatarPath?: string | null;
};

export function Avatar({ name, size = 36, imageUrl, avatarPath }: AvatarProps) {
  const { data: signedAvatar } = useSignedUrl('avatars', imageUrl ? null : avatarPath);
  const source = imageUrl ?? signedAvatar;

  if (source) {
    return (
      <Image
        fadeDuration={IMAGE_FADE_MS}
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
          backgroundColor: avatarFill(name),
        },
      ]}
    >
      <ThemedText
        type="smallBold"
        style={{ fontSize: size * 0.42, lineHeight: size * 0.5, color: AvatarInk }}
      >
        {avatarInitial(name)}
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
