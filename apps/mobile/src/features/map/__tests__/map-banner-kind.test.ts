import { describe, expect, it } from '@jest/globals';

import { mapBannerKind } from '@/features/map/map-banner-kind';

const none = {
  placing: false,
  noFriends: false,
  locationOff: false,
  loadFailed: false,
  hasWarning: false,
  heatHint: false,
  hiddenFriends: false,
};

describe('mapBannerKind', () => {
  it('shows nothing when nothing is wrong', () => {
    expect(mapBannerKind(none)).toBeNull();
  });

  it('shows the load notice when the map is missing data', () => {
    expect(mapBannerKind({ ...none, loadFailed: true })).toBe('loadFailed');
  });

  it('lets the location-off notice win over the load notice', () => {
    expect(mapBannerKind({ ...none, loadFailed: true, locationOff: true })).toBe('location');
  });

  it('shows the load notice before the softer hints', () => {
    expect(mapBannerKind({ ...none, loadFailed: true, heatHint: true, hiddenFriends: true })).toBe(
      'loadFailed',
    );
  });

  it('does not show the load notice while a pin is being placed', () => {
    expect(mapBannerKind({ ...none, loadFailed: true, placing: true })).toBeNull();
  });

  it('keeps the location-off notice while placing', () => {
    expect(mapBannerKind({ ...none, placing: true, locationOff: true })).toBe('location');
  });
});
