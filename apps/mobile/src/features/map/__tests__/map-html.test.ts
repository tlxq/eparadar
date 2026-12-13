import { describe, expect, it } from '@jest/globals';

import { buildMapHtml } from '@/features/map/map-html';
import { t } from '@/i18n';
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

  it('labels the attribution button in Swedish', () => {
    expect(MAP_HTML).toContain(
      `'AttributionControl.ToggleAttribution': "${t('mapLabels.attribution')}"`,
    );
    expect(MAP_HTML).toContain(`'AttributionControl.MapFeedback': "${t('mapLabels.feedback')}"`);
    expect(t('mapLabels.attribution')).toBe('Visa kartkällor');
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

describe('buildMapHtml marker titles', () => {
  const html = buildMapHtml('light');
  const fn = (name: string) => {
    const start = html.indexOf(`function ${name}(`);
    return html.slice(start, html.indexOf('function ', start + 10));
  };

  it('shows spot, warning and meetup titles in a capped chip under the marker, only from zoom 11.5', () => {
    expect(fn('spotHtml')).toContain('(titlesOn ? \'<span class="below pill">\'');
    expect(fn('spotHtml')).toContain('<span class="t">\' + escapeHtml(sp.title)');
    expect(fn('meetupHtml')).toContain('titlesOn');
    expect(html).toContain('let titlesOn = map.getZoom() >= 11.5;');
    expect(html).toContain('const nextTitles = map.getZoom() >= 11.5;');
    expect(fn('meetupHtml')).toContain('<span class="t">\' + escapeHtml(m.title)');
    expect(html).toMatch(/\.pill \.t \{[^}]*max-width: 120px;[^}]*text-overflow: ellipsis/);
  });

  it('never puts a raw title into the marker markup', () => {
    expect(fn('spotHtml')).not.toMatch(/(?<!escapeHtml\()sp\.title/);
    expect(fn('meetupHtml')).not.toMatch(/(?<!escapeHtml\()m\.title/);
  });

  it('lets the declutter hide the chips, with friends ahead of spots and meetups', () => {
    expect(html).toContain("querySelectorAll('.below, .status-bubble')");
    expect(html).toContain('var PRIORITY = { me: 7, person: 6, spot: 5, meet: 4, drop: 3 }');
  });
});
