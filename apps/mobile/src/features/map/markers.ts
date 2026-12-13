import { clockText, weekdayText } from '@/lib/time';
import { avatarFill, avatarInitial } from '@/lib/avatar-look';
import { carColorHex } from '@/features/map/car-colors';
import { meetupVibe, SPOT_ICONS, spotIconKey } from '@/features/map/map-icons';
import { countHereNow, spotTitle, type Spot } from '@/features/map/spots';
import type { MapPost } from '@/features/feed/api';
import type { Meetup } from '@/features/meetups/api';
import type { Car } from '@/features/cars/api';
import type { FriendLocation } from '@/features/map/api';
import type { Profile } from '@/features/profile/api';
import type { DbRow } from '@/lib/db-types';
import { t } from '@/i18n';

type LatLng = { lat: number; lng: number };
type AvatarUrls = Map<string, string>;

const NO_AVATARS: AvatarUrls = new Map();

function avatarUrl(avatarUrls: AvatarUrls, path: string | null | undefined): string | null {
  return path ? (avatarUrls.get(path) ?? null) : null;
}
type Motion = { moving: boolean; heading: number | null };

export function latestCarColor(
  cars: Pick<Car, 'color' | 'created_at'>[] | undefined,
): string | null {
  return (
    [...(cars ?? [])]
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .find((car) => car.color)?.color ?? null
  );
}

export function friendMarkers(
  friends: FriendLocation[] | undefined,
  avatarUrls: AvatarUrls = NO_AVATARS,
) {
  return (friends ?? []).map((f) => ({
    id: f.user_id,
    lat: f.lat,
    lng: f.lng,
    label: f.profile.display_name,
    initial: avatarInitial(f.profile.display_name),
    fill: avatarFill(f.profile.display_name),
    avatarUrl: avatarUrl(avatarUrls, f.profile.avatar_url),
    approximate: f.approximate_enabled,
    ring: carColorHex(latestCarColor(f.profile.cars)),
    heading: f.heading,
    moving: f.moving,
    updatedAt: new Date(f.updated_at).getTime(),
    status: f.status_text,
    statusExpiresAt: f.status_expires_at ? new Date(f.status_expires_at).getTime() : null,
    statusSetAt: f.status_set_at ? new Date(f.status_set_at).getTime() : null,
  }));
}

type FriendMarker = ReturnType<typeof friendMarkers>[number];

export function meMarker({
  devicePosition,
  motion,
  location,
  profile,
  cars,
  avatarUrls = NO_AVATARS,
}: {
  devicePosition: LatLng | null;
  motion: Motion;
  location: DbRow<'locations'> | null | undefined;
  profile: Profile | null | undefined;
  cars: Car[] | undefined;
  avatarUrls?: AvatarUrls;
}) {
  const stored =
    location?.lat != null && location.lng != null ? { lat: location.lat, lng: location.lng } : null;
  const position = devicePosition ?? stored;
  if (!position || !profile) return null;
  const ghost = !location?.sharing_enabled;
  return {
    lat: position.lat,
    lng: position.lng,
    label: profile.display_name,
    initial: avatarInitial(profile.display_name),
    fill: avatarFill(profile.display_name),
    avatarUrl: avatarUrl(avatarUrls, profile.avatar_url),
    ring: carColorHex(latestCarColor(cars)),
    ghost,
    approximate: !ghost && !!location?.approximate_enabled,
    moving: motion.moving,
    heading: motion.heading,
    status: ghost ? null : (location?.status_text ?? null),
    statusExpiresAt: location?.status_expires_at
      ? new Date(location.status_expires_at).getTime()
      : null,
  };
}

type MeMarker = ReturnType<typeof meMarker>;

export function meetupTimeLabel(startsAt: string, now: Date = new Date()): string {
  const start = new Date(startsAt);
  if (start.getTime() <= now.getTime()) return 'nu';
  const time = clockText(start);
  return start.toDateString() === now.toDateString() ? time : `${weekdayText(start)} ${time}`;
}

export function meetupMarkers(meetups: Meetup[] | undefined, now: Date = new Date()) {
  return (meetups ?? []).map((m) => ({
    id: m.id,
    lat: m.lat,
    lng: m.lng,
    icon: meetupVibe(m.vibe).icon,
    title: m.title,
    time: meetupTimeLabel(m.starts_at, now),
    interestCount: m.interest_count,
    hereNowCount: m.here_now_count,
  }));
}

export function spotMarkers(
  spots: Spot[] | undefined,
  friends: FriendMarker[],
  me: MeMarker,
  photoCounts: Record<string, number> | undefined,
  myUserId: string | null = null,
) {
  const people = friends.filter((f) => !f.approximate);
  const present = me && !me.ghost ? [...people, { lat: me.lat, lng: me.lng }] : people;
  return (spots ?? []).map((spot) => ({
    id: spot.id,
    kind: spot.kind,
    lat: spot.lat,
    lng: spot.lng,
    title: spotTitle(spot),
    icon: SPOT_ICONS[spotIconKey(spot)],
    hereNow: spot.kind === 'ragg' ? countHereNow(spot, present) : 0,
    photoCount: photoCounts?.[spot.id] ?? 0,
    expiresAt: new Date(spot.expires_at).getTime(),
    createdAt: new Date(spot.created_at).getTime(),
    mine: !!myUserId && spot.creator_id === myUserId,
  }));
}

export function postMarkers(posts: MapPost[] | undefined, avatarUrls: AvatarUrls = NO_AVATARS) {
  return (posts ?? []).map((post) => ({
    id: post.post_id,
    lat: post.lat,
    lng: post.lng,
    label: post.author?.display_name ?? t('mapLabels.post'),
    imageUrl: post.image_signed_url ?? avatarUrl(avatarUrls, post.author?.avatar_url),
    expiresAt: new Date(post.expires_at).getTime(),
  }));
}
