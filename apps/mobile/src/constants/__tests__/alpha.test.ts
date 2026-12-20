import { expect, test } from '@jest/globals';

import { alpha, Colors, MapColors } from '@eparadar/theme/colors';

test('alpha turns a token into rgba with the given opacity', () => {
  expect(alpha(Colors.dark.brand, 0.55)).toBe('rgba(255,138,61,0.55)');
  expect(alpha(MapColors.background, 0)).toBe('rgba(14,19,32,0)');
  expect(alpha(Colors.light.background, 1)).toBe('rgba(255,255,255,1)');
});
