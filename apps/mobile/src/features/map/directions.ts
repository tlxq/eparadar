import { Linking, Platform } from 'react-native';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';

import { fetchFriendLocations, fetchSpots } from '@/features/map/api';
import { fetchMeetupDetail } from '@/features/meetups/api';
import { meetupPhase } from '@/features/meetups/time';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';
import { isVisibleNow } from '@/lib/hide-timer';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';

export type Place = { lat: number; lng: number };

function validPlace(place: Place | null | undefined): place is Place {
  return (
    !!place &&
    Number.isFinite(place.lat) &&
    Number.isFinite(place.lng) &&
    Math.abs(place.lat) <= 90 &&
    Math.abs(place.lng) <= 180
  );
}

export function hasPlace(place: Place | null | undefined): boolean {
  return validPlace(place);
}

function googleLink(coords: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${coords}`;
}

export function directionsUrls(place: Place, os: string = Platform.OS): string[] | null {
  if (!validPlace(place)) return null;
  const coords = `${place.lat.toFixed(6)},${place.lng.toFixed(6)}`;
  if (os === 'android') return [`geo:${coords}?q=${coords}`, googleLink(coords)];
  if (os === 'ios') return [`https://maps.apple.com/?daddr=${coords}&dirflg=d`];
  return [googleLink(coords)];
}

export async function openDirections(place: Place): Promise<boolean> {
  const urls = directionsUrls(place);
  if (!urls) return false;
  for (const url of urls) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      continue;
    }
  }
  return false;
}

export async function showWay(readNewest: () => Promise<Place | null>): Promise<void> {
  let place: Place | null;
  try {
    place = await readNewest();
  } catch {
    showToast({ tone: 'error', message: t('directions.failed') });
    return;
  }
  if (!validPlace(place)) {
    showToast({ message: t('directions.gone') });
    return;
  }
  if (!(await openDirections(place))) {
    showToast({ tone: 'error', message: t('directions.failed') });
  }
}

function fresh<T>(client: QueryClient, queryKey: readonly unknown[], queryFn: () => Promise<T>) {
  return client.fetchQuery({ queryKey, queryFn, staleTime: 0 });
}

export function useShowWay() {
  const client = useQueryClient();
  const userId = useUserId();

  return {
    toFriend: (friendId: string) =>
      showWay(async () => {
        if (!userId) return null;
        const all = await fresh(client, queryKeys.friendLocations(userId), () =>
          fetchFriendLocations(userId),
        );
        const location = all.find((row) => row.user_id === friendId);
        return location && isVisibleNow(location) ? location : null;
      }),
    toSpot: (spotId: string) =>
      showWay(async () => {
        const all = await fresh(client, queryKeys.spots(), fetchSpots);
        const spot = all.find((row) => row.id === spotId);
        return spot && new Date(spot.expires_at).getTime() > Date.now() ? spot : null;
      }),
    toMeetup: (meetupId: string) =>
      showWay(async () => {
        if (!userId) return null;
        const meetup = await fresh(client, queryKeys.meetupDetail(meetupId), () =>
          fetchMeetupDetail(meetupId, userId),
        );
        return meetupPhase(meetup.starts_at) === 'over' ? null : meetup;
      }),
  };
}
