import { useEffect } from 'react';

import { t } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { recordMeetupJoined } from '@/lib/store-rating';
import * as Location from 'expo-location';
import { currentPosition } from '@/lib/current-position';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  checkInAtMeetup,
  createMeetup,
  deleteMeetup,
  fetchMeetupDetail,
  fetchMeetups,
  answerMeetupInvite,
  inviteToMeetup,
  setInterested,
} from '@/features/meetups/api';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { retryWhileFailed } from '@/lib/retry-while-failed';
import { showToast } from '@/store/toast';
import { maybeRequestNotificationPermission } from '@/lib/push-notifications';
import { useRealtimeTable } from '@/hooks/use-realtime-table';
import { ON_WEB } from '@/lib/platform';

export function useMeetups() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.meetups(),
    queryFn: fetchMeetups,
    refetchInterval: retryWhileFailed(),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.meetups() });

  useRealtimeTable({ channelName: 'meetups-list', table: 'meetups', onChange: invalidate });
  useRealtimeTable({
    channelName: 'meetups-list-interests',
    table: 'meetup_interests',
    onChange: invalidate,
  });
  useRealtimeTable({
    channelName: 'meetups-list-checkins',
    table: 'meetup_checkins',
    onChange: invalidate,
  });

  return query;
}

export function useMeetupDetail(meetupId: string | undefined, myUserId: string | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.meetupDetail(meetupId),
    queryFn: () => fetchMeetupDetail(meetupId!, myUserId!),
    enabled: !!meetupId && !!myUserId,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.meetupDetail(meetupId) });
  const filter = meetupId ? `meetup_id=eq.${meetupId}` : undefined;

  useRealtimeTable({
    channelName: `meetup-detail-interests-${meetupId}`,
    table: 'meetup_interests',
    filter,
    enabled: !!meetupId,
    onChange: invalidate,
  });
  useRealtimeTable({
    channelName: `meetup-detail-invites-${meetupId}`,
    table: 'meetup_invites',
    filter,
    enabled: !!meetupId,
    onChange: invalidate,
  });
  useRealtimeTable({
    channelName: `meetup-detail-checkins-${meetupId}`,
    table: 'meetup_checkins',
    filter,
    enabled: !!meetupId,
    onChange: invalidate,
  });

  return query;
}

export function useToggleInterest(meetupId: string, myUserId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (interested: boolean) => setInterested(meetupId, myUserId!, interested),
    onSuccess: (_data, interested) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meetupDetail(meetupId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.meetups() });
      if (interested) haptic('joined');
      if (interested && myUserId) {
        maybeRequestNotificationPermission(myUserId, 'meetup');
        void recordMeetupJoined(meetupId);
      }
    },
    onError: () => showToast({ tone: 'error', message: t('meetup.interestFailed') }),
  });
}

export function useInviteToMeetup(meetupId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (inviteeIds: string[]) => inviteToMeetup(meetupId, inviteeIds),
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meetupDetail(meetupId) });
      if (count > 0) showToast({ tone: 'success', message: t('meetupInvite.sent', { count }) });
    },
    onError: (error) => showToast({ tone: 'error', message: getErrorMessage(error) }),
  });
}

export function useAnswerMeetupInvite(meetupId: string, myUserId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (going: boolean) => answerMeetupInvite(meetupId, going),
    onSuccess: (_data, going) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meetupDetail(meetupId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.meetups() });
      if (going) {
        haptic('joined');
        if (myUserId) {
          maybeRequestNotificationPermission(myUserId, 'meetup');
          void recordMeetupJoined(meetupId);
        }
      }
    },
    onError: (error) => showToast({ tone: 'error', message: getErrorMessage(error) }),
  });
}

export function useCreateMeetup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createMeetup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meetups() });
      showToast({ tone: 'success', message: t('meetupForm.created') });
    },
    onError: (error) => showToast({ tone: 'error', message: getErrorMessage(error) }),
  });
}

export function useDeleteMeetup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteMeetup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meetups() });
    },
  });
}

export function useAutoCheckIn(meetupId: string | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!meetupId || ON_WEB) return;
    let cancelled = false;

    (async () => {
      const { status } = await Location.getForegroundPermissionsAsync();
      let granted = status === 'granted';
      if (!granted) {
        const result = await Location.requestForegroundPermissionsAsync();
        granted = result.status === 'granted';
      }
      if (!granted || cancelled) return;

      try {
        const position = await currentPosition();
        if (!position || cancelled) return;
        const isHere = await checkInAtMeetup(
          meetupId,
          position.coords.latitude,
          position.coords.longitude,
        );
        if (isHere) {
          queryClient.invalidateQueries({ queryKey: queryKeys.meetupDetail(meetupId) });
          queryClient.invalidateQueries({ queryKey: queryKeys.meetups() });
        }
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [meetupId, queryClient]);
}
