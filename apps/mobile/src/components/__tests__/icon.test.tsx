import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { ICONS } from '@eparadar/icons';
import { Icon } from '@/components/icon';

describe('Icon', () => {
  it('draws the regular weight by default and the fill weight when filled', async () => {
    const regular = await render(<Icon name="user" size={24} color="#fff" testID="i" />);
    const filled = await render(<Icon name="user" size={24} color="#fff" filled testID="i" />);
    const paths = (view: typeof regular) => JSON.stringify(view.toJSON());
    expect(paths(regular)).toContain(ICONS.user.regular[0].d);
    expect(paths(filled)).toContain(ICONS.user.fill[0].d);
    expect(paths(filled)).not.toContain(ICONS.user.regular[0].d);
  });

  it('has a regular, fill and duotone drawing for every name', () => {
    for (const icon of Object.values(ICONS)) {
      expect(icon.regular.length).toBeGreaterThan(0);
      expect(icon.fill.length).toBeGreaterThan(0);
      expect(icon.duotone.length).toBeGreaterThan(0);
    }
  });
});
