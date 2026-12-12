import { describe, expect, it } from '@jest/globals';

import {
  buildingPaint,
  LIGHT_PALETTE,
  mapLightAndSky,
  mapScheme,
  mapStyleUrl,
  markerTheme,
} from '@/features/map/map-style';

describe('mapScheme', () => {
  it('follows dark and falls back to light', () => {
    expect(mapScheme('dark')).toBe('dark');
    expect(mapScheme('light')).toBe('light');
    expect(mapScheme(null)).toBe('light');
    expect(mapScheme(undefined)).toBe('light');
  });
});

describe('mapStyleUrl', () => {
  it('uses a light OpenFreeMap style in light mode and the dark one in dark mode', () => {
    expect(mapStyleUrl('light')).toBe('https://tiles.openfreemap.org/styles/liberty');
    expect(mapStyleUrl('dark')).toBe('https://tiles.openfreemap.org/styles/dark');
  });
});

describe('buildingPaint', () => {
  it('extrudes buildings with a different wall colour per scheme', () => {
    const light = buildingPaint('light');
    const dark = buildingPaint('dark');
    expect(light['fill-extrusion-color']).not.toEqual(dark['fill-extrusion-color']);
    expect(light['fill-extrusion-vertical-gradient']).toBe(true);
  });
});

describe('mapLightAndSky', () => {
  it('gives each scheme its own sky', () => {
    expect(mapLightAndSky('light').sky['sky-color']).not.toBe(
      mapLightAndSky('dark').sky['sky-color'],
    );
    expect(mapLightAndSky('dark').light.anchor).toBe('map');
  });
});

describe('LIGHT_PALETTE', () => {
  it('has dark label text on a light halo', () => {
    expect(LIGHT_PALETTE.label).toBe('#1A1D24');
    expect(LIGHT_PALETTE.halo).toBe(LIGHT_PALETTE.land);
  });
});

describe('markerTheme', () => {
  it('gives light mode its own ring, shadow and ink', () => {
    const light = markerTheme('light');
    const dark = markerTheme('dark');
    expect(light.ink).not.toBe(dark.ink);
    expect(light.edge).not.toBe(dark.edge);
    expect(light.shadow).not.toBe(dark.shadow);
    expect(light.pillBg).not.toBe(dark.pillBg);
  });
});
