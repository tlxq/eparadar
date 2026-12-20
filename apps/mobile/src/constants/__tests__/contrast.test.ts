import { describe, expect, it } from '@jest/globals';

import { AvatarInk, AvatarPalette, Colors } from '@eparadar/theme/colors';

type Theme = (typeof Colors)['light' | 'dark'];
type Token = keyof Theme;
type Rgb = [number, number, number];

function parse(color: string): { rgb: Rgb; alpha: number } {
  const rgba = color.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/);
  if (rgba) {
    return { rgb: [+rgba[1], +rgba[2], +rgba[3]], alpha: +rgba[4] };
  }
  const hex = color.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (!hex) throw new Error(`Unknown colour ${color}`);
  const rgb = [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) as Rgb;
  return { rgb, alpha: hex[2] ? parseInt(hex[2], 16) / 255 : 1 };
}

function over(top: string, bottom: Rgb): Rgb {
  const { rgb, alpha } = parse(top);
  return rgb.map((c, i) => c * alpha + bottom[i] * (1 - alpha)) as Rgb;
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg: string, bg: string, base = '#FFFFFF'): number {
  const ground = over(bg, parse(base).rgb);
  const [a, b] = [luminance(over(fg, ground)), luminance(ground)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}

const SURFACES: Token[] = [
  'background',
  'gradientTop',
  'backgroundElement',
  'backgroundSelected',
  'tabBar',
];
const TEXT_ON_SURFACES: Token[] = [
  'text',
  'textSecondary',
  'brandOnSurface',
  'info',
  'success',
  'warning',
  'danger',
];
const TEXT_ON_FILL: [Token, Token][] = [
  ['brandText', 'brand'],
  ['onBadge', 'badge'],
  ['onDanger', 'danger'],
  ['onSuccess', 'success'],
  ['onScrim', 'scrimSurface'],
  ['qrInk', 'qrPaper'],
];
const PARTS_ON_SURFACES: Token[] = ['border', 'badge', 'brandOnSurface'];

function pairs(theme: Theme) {
  const rows: { fg: string; bg: string; ratio: number; min: number }[] = [];
  const add = (fg: Token, bg: string, bgColor: string, min: number) =>
    rows.push({ fg, bg, ratio: contrast(theme[fg], bgColor, theme.background), min });
  for (const fg of TEXT_ON_SURFACES) for (const bg of SURFACES) add(fg, bg, theme[bg], 4.5);
  for (const [fg, bg] of TEXT_ON_FILL) add(fg, bg, theme[bg], 4.5);
  for (const fg of PARTS_ON_SURFACES) for (const bg of SURFACES) add(fg, bg, theme[bg], 3);
  add('success', 'successSoft', theme.successSoft, 4.5);
  add('danger', 'dangerSoft', theme.dangerSoft, 4.5);
  rows.push({
    fg: 'brandOnSurface',
    bg: 'brandSoft on tabBar',
    ratio: contrast(theme.brandOnSurface, theme.brandSoft, theme.tabBar),
    min: 4.5,
  });
  return rows;
}

describe('contrast', () => {
  it('keeps the initials readable on every avatar colour', () => {
    const low = AvatarPalette.map((fill) => ({ fill, ratio: contrast(AvatarInk, fill) }))
      .filter((p) => p.ratio < 4.5)
      .map((p) => `${p.fill}: ${p.ratio.toFixed(2)}`);
    expect(low).toEqual([]);
  });

  it('matches the WCAG figures for known pairs', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#FFFFFF')).toBeLessThan(4.5);
    expect(contrast('#767676', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('rgba(0, 0, 0, 0.5)', '#FFFFFF')).toBeCloseTo(
      contrast('#808080', '#FFFFFF'),
      1,
    );
  });

  for (const mode of ['light', 'dark'] as const) {
    it(`${mode}: text is 4.5:1 and borders and icons 3:1 on every surface`, () => {
      const low = pairs(Colors[mode])
        .filter((p) => p.ratio < p.min)
        .map((p) => `${p.fg} on ${p.bg}: ${p.ratio.toFixed(2)} < ${p.min}`);
      expect(low).toEqual([]);
    });
  }
});
