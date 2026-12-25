import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ScreenHeader, ScreenHeaderSpacer } from '@/components/screen-header';

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));

describe('ScreenHeader on a tab', () => {
  it('shows the title as a header with its actions when nothing scrolls', async () => {
    const view = await render(<ScreenHeader root title="Flöde" actions={<Text>action</Text>} />);
    expect(view.getByRole('header').props.children).toBe('Flöde');
    expect(view.getByText('action')).toBeTruthy();
  });

  it('shows the same title and actions when a scroll position drives it', async () => {
    const view = await render(
      <ScreenHeader
        root
        title="Flöde"
        scrollY={{ value: 0 } as never}
        actions={<Text>action</Text>}
      />,
    );
    expect(view.getByRole('header').props.children).toBe('Flöde');
    expect(view.getByText('action')).toBeTruthy();
  });

  it('keeps a pushed screen on the back-button bar even with a scroll position', async () => {
    const view = await render(
      <ScreenHeader title="Inställningar" scrollY={{ value: 0 } as never} />,
    );
    expect(view.getByLabelText('Tillbaka')).toBeTruthy();
  });
});

describe('ScreenHeaderSpacer', () => {
  it('holds the room of the title but is hidden from the screen reader', async () => {
    const view = await render(<ScreenHeaderSpacer title="Flöde" hasActions />);
    expect(view.queryByText('Flöde')).toBeNull();
    expect(view.getByText('Flöde', { includeHiddenElements: true })).toBeTruthy();
  });
});
