import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Badge } from '@/components/badge';
import { Colors } from '@/constants/theme';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

describe('Badge', () => {
  it('draws the count in the on-badge colour on the badge fill', async () => {
    const view = await render(<Badge label="3" borderColor="#FFFFFF" />);
    expect(
      StyleSheet.flatten(view.getByText('3', { includeHiddenElements: true }).props.style).color,
    ).toBe(Colors.light.onBadge);
    const pill = view.getByText('3', { includeHiddenElements: true }).parent;
    expect(StyleSheet.flatten(pill?.props.style).backgroundColor).toBe(Colors.light.badge);
  });
});
