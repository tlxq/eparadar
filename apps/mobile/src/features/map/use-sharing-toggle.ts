import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AccessibilityInfo, Linking } from 'react-native';

import { useUserId } from '@/hooks/use-user-id';
import { setLocationSharing, setSharingUntil } from '@/features/map/api';
import { getErrorMessage } from '@/lib/errors';
import { haptic } from '@/lib/haptics';
import { enableLocationSharing, sharingStartedMessage } from '@/lib/location-sharing';
import {
  requestBackgroundLocation,
  startLocationSharing,
  stopLocationSharing,
} from '@/lib/location-task';
import { queryKeys } from '@/lib/query-keys';
import { chooseSharingUntil, sharingEndText } from '@/lib/sharing-duration';
import { showToast } from '@/store/toast';
import { t } from '@/i18n';

type SharingFailure = { message: string; blocked: boolean; cancelled: boolean };

type SharingOutcome = { failure: SharingFailure | null; background: boolean };

export function showSharingOutcome(outcome: SharingOutcome, value: boolean) {
  if (outcome.failure) {
    showSharingFailure(outcome.failure);
    return;
  }
  if (!value) return;
  showToast({
    tone: outcome.background ? 'success' : 'info',
    message: sharingStartedMessage(outcome.background),
  });
}

export function showSharingFailure(failure: SharingFailure) {
  showToast({
    tone: failure.cancelled ? 'info' : 'error',
    message: failure.message,
    action: failure.blocked
      ? { label: t('common.openSettings'), onPress: () => Linking.openSettings() }
      : undefined,
  });
}

export function useSharingToggle() {
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<boolean | null>(null);

  async function setSharing(value: boolean): Promise<SharingOutcome> {
    if (!userId) return { failure: null, background: false };
    let background = false;
    setBusy(true);
    setPending(value);
    try {
      if (value) {
        const result = await enableLocationSharing(userId);
        if (!result.ok) {
          return {
            failure: {
              message: result.reason,
              blocked: result.blocked,
              cancelled: result.cancelled,
            },
            background: false,
          };
        }
        background = result.background;
      } else {
        await stopLocationSharing();
        await setLocationSharing(userId, false);
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
      return { failure: null, background };
    } catch (error) {
      return {
        failure: { message: getErrorMessage(error), blocked: false, cancelled: false },
        background: false,
      };
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  async function toggleSharing(value: boolean): Promise<void> {
    const outcome = await setSharing(value);
    if (!outcome.failure) haptic(value ? 'sharingOn' : 'ghostOn');
    if (outcome.failure || (value && !outcome.background)) {
      showSharingOutcome(outcome, value);
      return;
    }
    AccessibilityInfo.announceForAccessibility(value ? t('map.ghostOff') : t('map.ghostOn'));
  }

  async function extendSharing(): Promise<void> {
    if (!userId) return;
    const until = await chooseSharingUntil();
    if (until === undefined) return;
    setBusy(true);
    try {
      await setSharingUntil(userId, until);
      await queryClient.invalidateQueries({ queryKey: queryKeys.myLocation(userId) });
      const time = sharingEndText(until);
      showToast({
        tone: 'success',
        message: time ? t('sharing.extended', { time }) : t('sharing.extendedUntilOff'),
      });
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  }

  async function enableBackground(): Promise<SharingFailure | null> {
    setBusy(true);
    try {
      const result = await requestBackgroundLocation();
      if (!result.granted) {
        return { message: result.reason, blocked: result.blocked, cancelled: result.cancelled };
      }
      await startLocationSharing();
      showToast({ tone: 'success', message: t('sharing.backgroundOn') });
      return null;
    } catch (error) {
      return { message: getErrorMessage(error), blocked: false, cancelled: false };
    } finally {
      setBusy(false);
    }
  }

  return { setSharing, toggleSharing, extendSharing, enableBackground, busy, pending };
}
