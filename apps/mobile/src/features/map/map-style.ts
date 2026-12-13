import { Colors, MapColors } from '@eparadar/theme/colors';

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
  land: '#F7F1E6',
  residential: '#F3EADB',
  park: '#D5EFD6',
  parkEdge: '#BFE3C2',
  wood: '#C9E8CC',
  sand: '#F4E8CC',
  water: '#BEDDF3',
  waterLabel: '#4F7FA3',
  building: '#ECE2D2',
  buildingEdge: '#DFD2BE',
  casing: '#E8DCCB',
  road: '#FFFFFF',
  roadMid: '#FFFFFF',
  roadMajor: '#FFFFFF',
  motorway: '#FFE6CC',
  motorwayEdge: '#F0CDA6',
  majorEdge: '#E3D3BD',
  path: '#FFFFFF',
  rail: '#DCCFBD',
  label: Colors.light.text,
  halo: '#F7F1E6',
  boundary: '#CDBFA9',
} as const;

export const NIGHT_PALETTE = {
  background: MapColors.background,
  water: '#0A1322',
  wood: '#121D17',
  park: '#13201A',
  residential: '#13151C',
  building: '#1B1E27',
  path: '#1A1D25',
  minor: '#22252E',
  major: '#5A3218',
  motorway: '#8A4A1F',
  rail: '#20232C',
  label: Colors.dark.textSecondary,
  halo: Colors.dark.background,
} as const;

const HEIGHT = ['coalesce', ['get', 'render_height'], 8];

const WALLS = {
  light: { wall: '#F3E6D3', roof: '#FFD9B8' },
  dark: { wall: '#232838', roof: '#3A3348' },
} as const;

export function buildingPaint(scheme: MapScheme) {
  const { wall, roof } = WALLS[scheme];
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

const SKIES = {
  light: {
    light: { anchor: 'map', position: [1.4, 210, 35], color: '#FFF1E0', intensity: 0.45 },
    sky: { sky: '#8FC8FF', horizon: '#FFE3C7', fog: '#FFEBD6' },
  },
  dark: {
    light: { anchor: 'map', position: [1.4, 200, 40], color: '#FFB27A', intensity: 0.55 },
    sky: { sky: '#0B0E1A', horizon: '#3B2A3E', fog: '#1A1424' },
  },
} as const;

export function mapLightAndSky(scheme: MapScheme) {
  const { light, sky } = SKIES[scheme];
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
      onInk: c.background,
      inkSoft: c.textSecondary,
      accent: c.brandOnSurface,
      surface: c.backgroundElement,
      frame: c.background,
      edge: c.background,
      shadow: 'rgba(26,29,36,0.28)',
      bubbleBg: c.background,
      bubbleInk: c.text,
      pillBg: 'rgba(255,255,255,0.94)',
      pillBorder: 'rgba(26,29,36,0.12)',
      labelShadow: '0 1px 3px rgba(255,255,255,0.95), 0 0 2px rgba(255,255,255,0.9)',
      track: 'rgba(26,29,36,0.18)',
      glass: c.text,
      success: c.success,
      onSuccess: c.background,
    } as const;
  }
  const c = Colors.dark;
  return {
    ink: c.text,
    onFill: c.brandText,
    onInk: c.background,
    inkSoft: c.textSecondary,
    accent: c.brandOnSurface,
    surface: MapColors.surface,
    frame: c.text,
    edge: MapColors.background,
    shadow: 'rgba(0,0,0,0.55)',
    bubbleBg: c.text,
    bubbleInk: c.background,
    pillBg: 'rgba(21,26,37,0.88)',
    pillBorder: 'rgba(255,255,255,0.1)',
    labelShadow: '0 1px 4px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.9)',
    track: 'rgba(255,255,255,0.22)',
    glass: MapColors.background,
    success: c.success,
    onSuccess: MapColors.onSuccess,
  } as const;
}
