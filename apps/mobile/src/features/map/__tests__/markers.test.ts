import { describe, expect, it } from '@jest/globals';

import { meetupTimeLabel, meMarker, spotMarkers } from '@/features/map/markers';
import type { Spot } from '@/features/map/spots';
import type { Profile } from '@/lib/profile';
import type { DbRow } from '@/lib/db-types';

const profile = { display_name: 'Tom', avatar_url: null } as Profile;
const still = { moving: false, heading: null };

function location(overrides: Partial<DbRow<'locations'>>) {
  return {
    lat: 59.3,
    lng: 18.0,
    sharing_enabled: true,
    status_text: 'Ute och rullar',
    status_expires_at: null,
    ...overrides,
  } as DbRow<'locations'>;
}

describe('meMarker', () => {
  it('prefers the device position over the stored one', () => {
    const me = meMarker({
      devicePosition: { lat: 1, lng: 2 },
      motion: still,
      location: location({}),
      profile,
    });
    expect(me).toMatchObject({ lat: 1, lng: 2, ghost: false, status: 'Ute och rullar' });
  });

  it('shows the signed URL of the profile avatar', () => {
    const avatarUrls = new Map([['u1/avatar-1.jpg', 'https://signed/u1']]);
    const withAvatar = meMarker({
      devicePosition: { lat: 1, lng: 2 },
      motion: still,
      location: location({}),
      profile: { ...profile, avatar_url: 'u1/avatar-1.jpg' },
      avatarUrls,
    });
    const unsigned = meMarker({
      devicePosition: { lat: 1, lng: 2 },
      motion: still,
      location: location({}),
      profile: { ...profile, avatar_url: 'u1/avatar-2.jpg' },
      avatarUrls,
    });
    expect(withAvatar?.avatarUrl).toBe('https://signed/u1');
    expect(unsigned?.avatarUrl).toBeNull();
  });

  it('hides the status in ghost mode', () => {
    const me = meMarker({
      devicePosition: null,
      motion: still,
      location: location({ sharing_enabled: false }),
      profile,
    });
    expect(me).toMatchObject({ ghost: true, status: null });
  });

  it('has no ghost and no live ring while the location is not known', () => {
    const me = meMarker({
      devicePosition: { lat: 1, lng: 2 },
      motion: still,
      location: undefined,
      profile,
    });
    expect(me).toMatchObject({ ghost: false, updatedAt: null, status: null });
  });

  it('shows a ghost for a person with no row', () => {
    const me = meMarker({
      devicePosition: { lat: 1, lng: 2 },
      motion: still,
      location: null,
      profile,
    });
    expect(me).toMatchObject({ ghost: true });
  });

  it('is null without a position or profile', () => {
    expect(meMarker({ devicePosition: null, motion: still, location: null, profile })).toBeNull();
  });
});

describe('spotMarkers', () => {
  const spot = {
    id: 's1',
    kind: 'ragg',
    lat: 59.3,
    lng: 18.0,
    name: 'Max',
    warning_type: null,
    expires_at: '2026-10-13T00:00:00Z',
    created_at: '2026-10-12T00:00:00Z',
    creator_id: 'u1',
  } as Spot;

  it('counts me as here unless I am a ghost', () => {
    const base = { devicePosition: { lat: 59.3, lng: 18.0 }, motion: still, profile };
    const visible = meMarker({ ...base, location: location({}) });
    const ghost = meMarker({ ...base, location: location({ sharing_enabled: false }) });
    expect(spotMarkers([spot], [], visible, { s1: 2 })[0]).toMatchObject({
      hereNow: 1,
      photoCount: 2,
    });
    expect(spotMarkers([spot], [], ghost, undefined)[0]).toMatchObject({
      hereNow: 0,
      photoCount: 0,
    });
  });

  it('marks only my own spots as mine', () => {
    const me = meMarker({
      devicePosition: null,
      motion: still,
      location: location({}),
      profile,
    });
    expect(spotMarkers([spot], [], me, undefined, 'u1')[0]).toMatchObject({ mine: true });
    expect(spotMarkers([spot], [], me, undefined, 'u2')[0]).toMatchObject({ mine: false });
    expect(spotMarkers([spot], [], me, undefined)[0]).toMatchObject({ mine: false });
  });
});

describe('meetupTimeLabel', () => {
  const now = new Date(2026, 9, 12, 18, 0);

  it('shows only the time for today', () => {
    expect(meetupTimeLabel(new Date(2026, 9, 12, 20, 5).toISOString(), now)).toBe('20:05');
  });

  it('adds the weekday for another day', () => {
    expect(meetupTimeLabel(new Date(2026, 9, 17, 9, 30).toISOString(), now)).toBe('lör 09:30');
    expect(meetupTimeLabel(new Date(2026, 9, 15, 19, 0).toISOString(), now)).toBe('tors 19:00');
  });

  it('says nu once it has started', () => {
    expect(meetupTimeLabel(new Date(2026, 9, 12, 17, 0).toISOString(), now)).toBe('nu');
  });
});
