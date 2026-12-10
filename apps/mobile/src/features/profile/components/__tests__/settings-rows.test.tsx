import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));

import { LinkRow } from '@/features/profile/components/settings-rows';

describe('LinkRow', () => {
  it('reads its own label, not the icon glyph', async () => {
    const screen = await render(
      <LinkRow label="Logga ut" icon="log-out-outline" role="button" onPress={jest.fn()} />,
    );
    expect(screen.getByRole('button').props.accessibilityLabel).toBe('Logga ut');
  });
});
