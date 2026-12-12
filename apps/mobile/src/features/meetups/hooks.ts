import { useEffect } from 'react';

import { t } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { recordMeetupJoined } from '@/lib/store-rating';
import * as Location from 'expo-location';
import { Platform } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  checkInAtMeetup,
  createMeetup,
  deleteMeetup,
  fetchMeetupDetail,
  fetchMeetups,
  fetchMyMeetupInvites,
  answerMeetupInvite,
  inviteToMeetup,
  setInterested,
} from '@/features/meetups/api';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { maybeRequestNotificationPermission } from '@/lib/push-notifications';
import { useRealtimeTable } from '@/hooks/use-realtime-table';

export function useMeetups() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.meetups(),
    queryFn: fetchMeetups,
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

export function useMyMeetupInvites(myUserId: string | null | undefined) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.myMeetupInvites(myUserId ?? undefined),
    queryFn: () => fetchMyMeetupInvites(myUserId!),
    enabled: !!myUserId,
  });

  useRealtimeTable({
    channelName: `meetup-invites:${myUserId}`,
    table: 'meetup_invites',
    filter: `invitee_id=eq.${myUserId}`,
    enabled: !!myUserId,
    onChange: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.myMeetupInvites(myUserId ?? undefined) }),
  });

  useRealtimeTable({
    channelName: `meetup-interests:${myUserId}`,
    table: 'meetup_interests',
    filter: `user_id=eq.${myUserId}`,
    enabled: !!myUserId,
    onChange: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.myMeetupInvites(myUserId ?? undefined) }),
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
      queryClient.invalidateQueries({ queryKey: queryKeys.myMeetupInvites(myUserId) });
      if (interested) haptic('joined');
      if (interested && myUserId) {
        maybeRequestNotificationPermission(myUserId, 'meetup');
        void recordMeetupJoined(meetupId);
      }
    },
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
      queryClient.invalidateQueries({ queryKey: queryKeys.myMeetupInvites(myUserId) });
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
    if (!meetupId || Platform.OS === 'web') return;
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
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled) return;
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
