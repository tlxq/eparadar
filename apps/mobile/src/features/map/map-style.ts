import { alpha, AvatarInk, Colors, MapColors } from '@eparadar/theme/colors';
import { MapPalette } from '@eparadar/theme/map';

export type MapScheme = 'light' | 'dark';

export const MAP_PITCH = 35;

const STYLE_URLS: Record<MapScheme, string> = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark',
};

export function mapStyleUrl(scheme: MapScheme) {
  return STYLE_URLS[scheme];
}

export function mapScheme(value: string | null | undefined): MapScheme {
  return value === 'dark' ? 'dark' : 'light';
}

export const LIGHT_PALETTE = {
  ...MapPalette.light,
  label: Colors.light.text,
  halo: MapPalette.light.land,
} as const;

export const NIGHT_PALETTE = {
  background: MapColors.background,
  ...MapPalette.night,
  label: Colors.dark.textSecondary,
  halo: Colors.dark.background,
} as const;

const HEIGHT = ['coalesce', ['get', 'render_height'], 8];

export function buildingPaint(scheme: MapScheme) {
  const { wall, roof } = MapPalette.buildings[scheme];
  return {
    'fill-extrusion-color': ['interpolate', ['linear'], HEIGHT, 0, wall, 30, roof],
    'fill-extrusion-height': [
      'interpolate',
      ['linear'],
      ['zoom'],
      14,
      0,
      14.8,
      ['*', 1.35, HEIGHT],
    ],
    'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
    'fill-extrusion-opacity': 1,
    'fill-extrusion-vertical-gradient': true,
  };
}

export function mapLightAndSky(scheme: MapScheme) {
  const { light, sky } = MapPalette.sky[scheme];
  return {
    light,
    sky: {
      'sky-color': sky.sky,
      'horizon-color': sky.horizon,
      'fog-color': sky.fog,
      'sky-horizon-blend': 0.6,
      'horizon-fog-blend': 0.7,
      'fog-ground-blend': 0.4,
      'atmosphere-blend': 0.6,
    },
  };
}

export function markerTheme(scheme: MapScheme) {
  if (scheme === 'light') {
    const c = Colors.light;
    return {
      ink: c.text,
      onFill: c.brandText,
      onAvatar: AvatarInk,
      onInk: c.background,
      inkSoft: c.textSecondary,
      accent: c.brandOnSurface,
      surface: c.backgroundElement,
      frame: c.background,
      edge: c.background,
      shadow: alpha(c.text, 0.28),
      bubbleBg: c.background,
      bubbleInk: c.text,
      pillBg: alpha(c.background, 0.94),
      pillBorder: alpha(c.text, 0.12),
      labelShadow: `0 1px 3px ${alpha(c.background, 0.95)}, 0 0 2px ${alpha(c.background, 0.9)}`,
      track: alpha(c.text, 0.18),
      glass: c.text,
      success: c.success,
      onSuccess: c.background,
    } as const;
  }
  const c = Colors.dark;
  return {
    ink: c.text,
    onFill: c.brandText,
    onAvatar: AvatarInk,
    onInk: c.background,
    inkSoft: c.textSecondary,
    accent: c.brandOnSurface,
    surface: MapColors.surface,
    frame: c.text,
    edge: MapColors.background,
    shadow: alpha(c.scrim, 0.55),
    bubbleBg: c.text,
    bubbleInk: c.background,
    pillBg: alpha(MapColors.pill, 0.88),
    pillBorder: alpha(c.onScrim, 0.1),
    labelShadow: `0 1px 4px ${alpha(c.scrim, 0.95)}, 0 0 2px ${alpha(c.scrim, 0.9)}`,
    track: alpha(c.onScrim, 0.22),
    glass: MapColors.background,
    success: c.success,
    onSuccess: MapColors.onSuccess,
  } as const;
}
