import { describe, expect, it, jest } from '@jest/globals';
import { act, render } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { MapListButton } from '@/features/map/components/map-list-button';

jest.mock('@/lib/platform', () => ({ ON_WEB: true }));

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

describe('MapListButton on the web', () => {
  it('stays hidden, since the browser always claims a screen reader is on', async () => {
    jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
    const ui = await render(<MapListButton bottom={0} onPress={jest.fn()} />);
    await act(async () => {});
    expect(ui.queryByLabelText('Visa som lista')).toBeNull();
  });
});
