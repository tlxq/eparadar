import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Avatar } from '@/components/avatar';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { polareLink } from '@/features/friends/polare-link';
import { useProfile } from '@/features/profile/hooks';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

const AVATAR_SIZE = 56;

export function PolareLinkCard({ qrSize = 200 }: { qrSize?: number }) {
  const theme = useTheme();
  const { data: profile } = useProfile();
  const name = profile?.display_name ?? '';
  const username = profile?.username;

  return (
    <View style={[styles.card, { backgroundColor: theme.brand }]}>
      <View style={[styles.qrFrame, { backgroundColor: theme.qrPaper }]}>
        {username ? (
          <View accessible accessibilityLabel={t('addFriend.qrLabel', { name })}>
            <QRCode
              value={polareLink(username)}
              size={qrSize}
              color={theme.qrInk}
              backgroundColor={theme.qrPaper}
              ecl="H"
              quietZone={0}
            />
            <View style={styles.qrAvatar}>
              <View style={[styles.qrAvatarBorder, { borderColor: theme.qrPaper }]}>
                <Avatar name={name || '?'} avatarPath={profile?.avatar_url} size={AVATAR_SIZE} />
              </View>
            </View>
          </View>
        ) : (
          <Skeleton width={qrSize} height={qrSize} radius={Radius.md} />
        )}
      </View>
      <View style={styles.names}>
        <ThemedText type="subtitle" style={{ color: theme.brandText }}>
          {name}
        </ThemedText>
        {username ? (
          <ThemedText type="small" style={{ color: theme.brandText }}>
            @{username}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.xl + Spacing.one,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
  },
  qrFrame: { borderRadius: Radius.lg, padding: Spacing.three },
  qrAvatar: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrAvatarBorder: { borderRadius: AVATAR_SIZE, borderWidth: 4 },
  names: { alignItems: 'center' },
});
