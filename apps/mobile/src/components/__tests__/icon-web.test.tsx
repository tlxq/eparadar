import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { Icon } from '@/components/icon';

jest.mock('@/lib/platform', () => ({ ON_WEB: true }));

describe('Icon on the web', () => {
  it('hides itself with aria-hidden and passes no native-only props to the svg', async () => {
    const view = await render(<Icon name="user" size={24} color="#fff" testID="i" />);
    const svg = JSON.stringify(view.toJSON());
    expect(svg).toContain('"aria-hidden":true');
    expect(svg).not.toContain('accessibilityElementsHidden');
    expect(svg).not.toContain('importantForAccessibility');
  });
});
