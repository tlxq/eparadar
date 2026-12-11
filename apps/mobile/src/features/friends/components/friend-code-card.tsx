import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Svg, { Circle } from 'react-native-svg';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Avatar } from '@/components/avatar';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { fetchFriendCode, type FriendCode } from '@/features/friends/friend-code';
import { useProfile } from '@/features/profile/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';
import { queryKeys } from '@/lib/query-keys';
import { MINUTE_MS, pad2 } from '@/lib/time';

const LIFETIME_MS = 5 * MINUTE_MS;
const AVATAR_SIZE = 56;
const RING_SIZE = 22;
const RING_STROKE = 3;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function formatRemaining(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${pad2(seconds)}`;
}

export function useFriendCode() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const now = useNow();

  const {
    data: code,
    isError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.friendCode(userId),
    queryFn: () => fetchFriendCode(false),
    enabled: !!userId,
    gcTime: 0,
  });

  const rotate = useMutation({
    mutationFn: () => fetchFriendCode(true),
    onSuccess: (next: FriendCode) => queryClient.setQueryData(queryKeys.friendCode(userId), next),
  });

  const remainingMs = code ? Math.min(LIFETIME_MS, new Date(code.expires_at).getTime() - now) : 0;
  const expired = !!code && remainingMs <= 0;

  useEffect(() => {
    if (expired) refetch();
  }, [expired, refetch]);

  return {
    code: expired ? undefined : code,
    remainingMs,
    isError,
    renewing: rotate.isPending,
    renew: () => (isError ? refetch() : rotate.mutate()),
  };
}

type FriendCodeState = ReturnType<typeof useFriendCode>;

function CountdownRing({ fraction }: { fraction: number }) {
  const theme = useTheme();
  return (
    <Svg width={RING_SIZE} height={RING_SIZE}>
      <Circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        stroke={`${theme.brandText}4D`}
        strokeWidth={RING_STROKE}
        fill="none"
      />
      <Circle
        cx={RING_SIZE / 2}
        cy={RING_SIZE / 2}
        r={RING_RADIUS}
        stroke={theme.brandText}
        strokeWidth={RING_STROKE}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
        strokeDashoffset={RING_CIRCUMFERENCE * (1 - fraction)}
        transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
      />
    </Svg>
  );
}

export function FriendCodeCard({
  state,
  qrSize = 200,
}: {
  state: FriendCodeState;
  qrSize?: number;
}) {
  const theme = useTheme();
  const { data: profile } = useProfile();
  const name = profile?.display_name ?? '';
  const { code, remainingMs, isError } = state;

  return (
    <View style={styles.wrap}>
      <View style={[styles.card, { backgroundColor: theme.brand }]}>
        <View style={[styles.qrFrame, { backgroundColor: theme.qrPaper }]}>
          {code ? (
            <View accessible accessibilityLabel={t('friendCode.qrLabel', { name })}>
              <QRCode
                value={code.code}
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
        <ThemedText type="subtitle" style={{ color: theme.brandText }}>
          {name}
        </ThemedText>
        {code ? (
          <View style={styles.timer}>
            <CountdownRing fraction={Math.min(1, remainingMs / LIFETIME_MS)} />
            <ThemedText type="caption" style={{ color: theme.brandText }}>
              {t('friendCode.validFor', { time: formatRemaining(remainingMs) })}
            </ThemedText>
          </View>
        ) : (
          <Skeleton width={120} height={32} radius={Radius.md} />
        )}
      </View>
      {isError ? (
        <ThemedText type="error" style={styles.center}>
          {t('friendCode.loadFailed')}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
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
  timer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  center: { textAlign: 'center' },
});
