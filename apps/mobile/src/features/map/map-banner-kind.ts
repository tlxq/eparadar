export type MapBannerKind =
  'noFriends' | 'location' | 'loadFailed' | 'warning' | 'heat' | 'hiddenFriends';

type MapBannerState = {
  placing: boolean;
  noFriends: boolean;
  locationOff: boolean;
  loadFailed: boolean;
  hasWarning: boolean;
  heatHint: boolean;
  hiddenFriends: boolean;
};

export function mapBannerKind(state: MapBannerState): MapBannerKind | null {
  if (state.placing) return state.locationOff ? 'location' : null;
  if (state.noFriends) return 'noFriends';
  if (state.locationOff) return 'location';
  if (state.loadFailed) return 'loadFailed';
  if (state.hasWarning) return 'warning';
  if (state.heatHint) return 'heat';
  if (state.hiddenFriends) return 'hiddenFriends';
  return null;
}
