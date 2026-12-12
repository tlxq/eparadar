import { ICONS, type IconName, type IconWeight } from '@eparadar/icons';

import { t } from '@/i18n';
import { Colors, MapColors } from '@eparadar/theme/colors';

const GLYPH_SCALE = 28 / 256;
const GLYPH_OFFSET = 10;

type MarkerTone = { disc: string; ink: string };

const MARKER_TONES = {
  ragg: { disc: Colors.dark.brand, ink: Colors.dark.brandText },
  warn: { disc: Colors.dark.warning, ink: Colors.dark.brandText },
  meet: { disc: MapColors.meet, ink: Colors.dark.text },
} as const satisfies Record<string, MarkerTone>;

function shapesSvg(name: IconName, weight: IconWeight): string {
  return ICONS[name][weight]
    .map((shape) => {
      const opacity = 'opacity' in shape ? ` opacity="${shape.opacity}"` : '';
      return `<path d="${shape.d}"${opacity}/>`;
    })
    .join('');
}

export function glyphIcon(name: IconName, weight: IconWeight, color: string): string {
  return `<svg viewBox="0 0 256 256" fill="${color}" xmlns="http://www.w3.org/2000/svg">${shapesSvg(name, weight)}</svg>`;
}

function discIcon(name: IconName, tone: MarkerTone): string {
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="24" fill="${tone.disc}"/><g transform="translate(${GLYPH_OFFSET} ${GLYPH_OFFSET}) scale(${GLYPH_SCALE})" fill="${tone.ink}">${shapesSvg(name, 'duotone')}</g></svg>`;
}

export const SPOT_ICONS = {
  ragg: discIcon('car-profile', MARKER_TONES.ragg),
  vagarbete: discIcon('traffic-cone', MARKER_TONES.warn),
  halka: discIcon('snowflake', MARKER_TONES.warn),
  grop: discIcon('warning-diamond', MARKER_TONES.warn),
  avstangt: discIcon('barricade', MARKER_TONES.warn),
} as const;

type SpotIconKey = keyof typeof SPOT_ICONS;

export function spotIconKey(spot: { kind: string; warning_type: string | null }): SpotIconKey {
  if (spot.kind === 'ragg') return 'ragg';
  const key = spot.warning_type as SpotIconKey | null;
  return key && key in SPOT_ICONS ? key : 'vagarbete';
}

export const MEETUP_VIBES = [
  {
    key: 'cruising',
    label: t('vibes.cruising'),
    hint: t('vibes.cruisingHint'),
    icon: discIcon('road-horizon', MARKER_TONES.meet),
  },
  {
    key: 'hang',
    label: t('words.talk'),
    hint: t('vibes.hangHint'),
    icon: discIcon('users-three', MARKER_TONES.meet),
  },
  {
    key: 'fest',
    label: t('vibes.fest'),
    hint: t('vibes.festHint'),
    icon: discIcon('confetti', MARKER_TONES.meet),
  },
  {
    key: 'kak',
    label: t('vibes.kak'),
    hint: t('vibes.kakHint'),
    icon: discIcon('hamburger', MARKER_TONES.meet),
  },
] as const;

export const MEETUP_ICON = discIcon('calendar-dots', MARKER_TONES.meet);

export type MeetupVibe = (typeof MEETUP_VIBES)[number]['key'];

export function meetupVibe(key: string | null | undefined) {
  return MEETUP_VIBES.find((vibe) => vibe.key === key) ?? MEETUP_VIBES[0];
}
