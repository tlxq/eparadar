import { Image, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useSignedUrl } from '@/hooks/use-signed-url';
import { useTheme } from '@/hooks/use-theme';
import { avatarFill, avatarInitial } from '@/lib/avatar-look';

type AvatarProps = {
  name: string;
  size?: number;
  imageUrl?: string | null;
  avatarPath?: string | null;
  ring?: string;
};

export function Avatar({ name, size = 36, imageUrl, avatarPath, ring }: AvatarProps) {
  if (!ring) {
    return <AvatarFace name={name} size={size} imageUrl={imageUrl} avatarPath={avatarPath} />;
  }
  return (
    <View
      testID="avatar-ring"
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: Radius.pill,
          borderWidth: Spacing.half,
          borderColor: ring,
        },
      ]}
    >
      <AvatarFace
        name={name}
        size={size - Spacing.half * 4}
        imageUrl={imageUrl}
        avatarPath={avatarPath}
      />
    </View>
  );
}

type AvatarFaceProps = Omit<AvatarProps, 'ring' | 'size'> & { size: number };

function AvatarFace({ name, size, imageUrl, avatarPath }: AvatarFaceProps) {
  const theme = useTheme();
  const { data: signedAvatar } = useSignedUrl('avatars', imageUrl ? null : avatarPath);
  const source = imageUrl ?? signedAvatar;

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
          backgroundColor: avatarFill(name),
        },
      ]}
    >
      <ThemedText
        type="smallBold"
        style={{ fontSize: size * 0.42, lineHeight: size * 0.5, color: theme.brandText }}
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
