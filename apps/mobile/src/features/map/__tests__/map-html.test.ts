import { describe, expect, it } from '@jest/globals';

import { buildMapHtml } from '@/features/map/map-html';
import { MAP_PITCH } from '@/features/map/map-style';

const MAP_HTML = buildMapHtml('dark');

describe('buildMapHtml', () => {
  it('ships MapLibre inside the page instead of loading it from the network', () => {
    expect(MAP_HTML).not.toContain('unpkg.com');
    expect(MAP_HTML).not.toMatch(/<script[^>]+src=/);
    expect(MAP_HTML).toContain('maplibregl');
  });

  it('runs MapLibre as a classic script with its worker inlined', () => {
    expect(MAP_HTML).not.toContain('import.meta');
    expect(MAP_HTML).toContain('maplibregl.setWorkerUrl(URL.createObjectURL(new Blob([');
  });

  it('keeps the tile source on openfreemap', () => {
    expect(MAP_HTML).toContain('https://tiles.openfreemap.org/styles/dark');
  });

  it('picks the style per color scheme', () => {
    const light = buildMapHtml('light');
    expect(light).toContain("const SCHEME = 'light'");
    expect(light).toContain('https://tiles.openfreemap.org/styles/liberty');
    expect(light).not.toContain('https://tiles.openfreemap.org/styles/dark');
    expect(MAP_HTML).toContain("const SCHEME = 'dark'");
  });

  it('tilts the map by default', () => {
    expect(MAP_HTML).toContain(`pitch: ${MAP_PITCH},`);
  });

  it('has scripts that parse as JavaScript', () => {
    const scripts = [...MAP_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    expect(scripts).toHaveLength(2);
    scripts.forEach((code) => expect(() => new Function(code)).not.toThrow());
    const light = [...buildMapHtml('light').matchAll(/<script>([\s\S]*?)<\/script>/g)];
    light.forEach((m) => expect(() => new Function(m[1])).not.toThrow());
  });
});

describe('buildMapHtml markers', () => {
  it('keeps the dark marker colours out of light mode', () => {
    const light = buildMapHtml('light');
    expect(light).not.toContain('rgba(21,26,37,0.88)');
    expect(light).not.toContain('rgba(0,0,0,0.55)');
    expect(buildMapHtml('dark')).toContain('rgba(0,0,0,0.55)');
  });

  it('draws the tile as a round disc', () => {
    expect(buildMapHtml('light')).toMatch(/\.tile \{[^}]*border-radius: 50%/);
  });
});
