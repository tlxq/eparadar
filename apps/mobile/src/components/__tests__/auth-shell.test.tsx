import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

import { AuthShell } from '@/components/auth-shell';

describe('AuthShell', () => {
  it('keeps the footer outside the scrolling content so it stays above the keyboard', async () => {
    const screen = await render(
      <AuthShell title="Titel" subtitle="Under" footer={<Text>Nästa</Text>}>
        <Text>Fält</Text>
      </AuthShell>,
    );

    const insideScroll = (text: string) => {
      let node = screen.getByText(text).parent;
      while (node) {
        if (node.type === 'RCTScrollView') return true;
        node = node.parent;
      }
      return false;
    };

    expect(insideScroll('Fält')).toBe(true);
    expect(insideScroll('Nästa')).toBe(false);
  });
});
