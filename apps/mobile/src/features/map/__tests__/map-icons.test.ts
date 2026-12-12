import { describe, expect, it } from '@jest/globals';

import { MEETUP_ICON, MEETUP_VIBES, SPOT_ICONS } from '@/features/map/map-icons';

describe('map icons', () => {
  const all = [...Object.values(SPOT_ICONS), ...MEETUP_VIBES.map((v) => v.icon), MEETUP_ICON];

  it('draws every marker as a disc with a glyph on it', () => {
    for (const svg of all) {
      expect(svg).toContain('<svg');
      expect(svg).toContain('<circle');
      expect(svg).toContain('<path');
    }
  });

  it('does not depend on a font', () => {
    for (const svg of all) expect(svg).not.toContain('<text');
  });
});
