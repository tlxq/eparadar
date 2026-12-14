import { Loader } from '@/components/loader';
import type { IconName } from '@eparadar/icons';
import { t } from '@/i18n';
import { useEffect, useRef } from 'react';
import { Icon } from '@/components/icon';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ModalHeader } from '@/components/modal-header';
import { ScreenBackground } from '@/components/screen-background';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import {
  normalizeFriendCode,
  redeemFriendCode,
  type RedeemOutcome,
  type RedeemResult,
} from '@/features/friends/friend-code';
import { useStartChat } from '@/features/chat/use-start-chat';
import { useTheme } from '@/hooks/use-theme';
import { getErrorMessage } from '@/lib/errors';
import { maybeRequestNotificationPermission } from '@/lib/push-notifications';
import { queryKeys } from '@/lib/query-keys';
import { useUserId } from '@/hooks/use-user-id';
import { haptic } from '@/lib/haptics';

type Copy = {
  title: string;
  message: string;
  icon: IconName;
  tone: 'success' | 'info' | 'error';
};

function copyFor(outcome: RedeemOutcome, name: string): Copy {
  switch (outcome) {
    case 'sent':
      return {
        title: t('redeem.sentTitle', { name }),
        message: t('redeem.whenAccepts', { name }),
        icon: 'check',
        tone: 'success',
      };
    case 'accepted':
      return {
        title: t('redeem.acceptedTitle', { name }),
        message: t('redeem.acceptedMessage', { name }),
        icon: 'users',
        tone: 'success',
      };
    case 'already_sent':
      return {
        title: t('redeem.alreadySentTitle'),
        message: t('redeem.whenAccepts', { name }),
        icon: 'clock',
        tone: 'info',
      };
    case 'already_friends':
      return {
        title: t('redeem.alreadyFriendsTitle', { name }),
        message: t('redeem.alreadyFriendsMessage'),
        icon: 'users',
        tone: 'info',
      };
    case 'own_code':
      return {
        title: t('redeem.ownTitle'),
        message: t('redeem.ownMessage'),
        icon: 'user-circle',
        tone: 'info',
      };
    case 'invalid':
      return {
        title: t('redeem.invalidTitle'),
        message: t('redeem.invalidMessage'),
        icon: 'warning-circle',
        tone: 'error',
      };
  }
}

type Props = {
  code: string;
  onScanAgain: () => void;
  onDone: () => void;
};

export function RedeemPanel({ code, onScanAgain, onDone }: Props) {
  const theme = useTheme();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const started = useRef(false);

  const redeem = useMutation({
    mutationFn: (code: string) => redeemFriendCode(code),
    onSuccess: (result: RedeemResult) => {
      if (result.outcome === 'sent' || result.outcome === 'accepted') {
        if (result.outcome === 'accepted') haptic('friendAccepted');
        queryClient.invalidateQueries({ queryKey: queryKeys.friends(userId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.friendRequests(userId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.outgoingRequests(userId) });
        if (userId) {
          maybeRequestNotificationPermission(
            userId,
            result.outcome === 'accepted' ? 'friend_accepted' : 'friend_request',
          );
        }
      }
    },
  });

  const { mutate } = redeem;

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    mutate(normalizeFriendCode(code));
  }, [code, mutate]);

  const result = redeem.data;
  const copy: Copy | null = result
    ? copyFor(result.outcome, result.display_name ?? t('redeem.theFriend'))
    : redeem.isError
      ? {
          title: t('redeem.failed'),
          message: getErrorMessage(redeem.error),
          icon: 'warning-circle',
          tone: 'error',
        }
      : null;

  const badgeColor =
    copy?.tone === 'success' ? theme.success : copy?.tone === 'error' ? theme.danger : theme.brand;
  const onBadgeColor =
    copy?.tone === 'success'
      ? theme.onSuccess
      : copy?.tone === 'error'
        ? theme.onDanger
        : theme.brandText;
  const failed = copy?.tone === 'error';
  const canChat =
    !!result?.user_id && (result.outcome === 'accepted' || result.outcome === 'already_friends');
  const { startChat, busy } = useStartChat();

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ModalHeader title={t('words.addFriend')} leading="close" />
        <View style={styles.body} accessibilityLiveRegion="polite">
          {!copy ? (
            <>
              <Loader color={theme.brandOnSurface} size={40} />
              <ThemedText themeColor="textSecondary">{t('redeem.adding')}</ThemedText>
            </>
          ) : (
            <>
              <View>
                {result?.user_id ? (
                  <Avatar
                    name={result.display_name ?? '?'}
                    avatarPath={result.avatar_url}
                    size={96}
                  />
                ) : (
                  <View style={[styles.iconTile, { backgroundColor: theme.backgroundElement }]}>
                    <Icon name={copy.icon} size={24} color={badgeColor} />
                  </View>
                )}
                {result?.user_id ? (
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: badgeColor, borderColor: theme.background },
                    ]}
                  >
                    <Icon name={copy.icon} size={16} color={onBadgeColor} />
                  </View>
                ) : null}
              </View>
              <ThemedText type="subtitle" style={styles.center} accessibilityRole="header">
                {copy.title}
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.center}>
                {copy.message}
              </ThemedText>
            </>
          )}
        </View>
        <View style={styles.footer}>
          {failed ? (
            <Button label={t('redeem.scanAgain')} icon="scan" onPress={onScanAgain} />
          ) : null}
          {canChat ? (
            <>
              <Button
                label={t('redeem.sendMessage')}
                icon="chat-circle"
                loading={busy}
                onPress={() => result?.user_id && startChat(result.user_id, { replace: true })}
              />
              <Button label={t('common.done')} variant="secondary" onPress={onDone} />
            </>
          ) : (
            <Button
              label={failed ? t('common.back') : t('common.done')}
              variant={failed ? 'secondary' : 'primary'}
              disabled={!copy}
              onPress={onDone}
            />
          )}
        </View>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  iconTile: {
    width: 96,
    height: 96,
    borderRadius: Radius.xl + Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 34,
    height: 34,
    borderRadius: Radius.pill,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  footer: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two, gap: Spacing.two },
});
