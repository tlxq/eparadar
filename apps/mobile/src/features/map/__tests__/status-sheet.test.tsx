import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';

import { StatusSheet } from '@/features/map/status-sheet';
import { setMapStatus } from '@/features/map/status';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    SafeAreaProvider: View,
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

jest.mock('@/features/map/status', () => ({
  ...jest.requireActual<object>('@/features/map/status'),
  setMapStatus: jest.fn(async () => undefined),
}));

const mockedSet = jest.mocked(setMapStatus);

function renderSheet(props: { current?: string | null; ghost?: boolean } = {}) {
  const onSaved = jest.fn();
  const onClose = jest.fn();
  const view = render(
    <StatusSheet
      userId="u1"
      current={props.current ?? null}
      ghost={props.ghost ?? false}
      onClose={onClose}
      onSaved={onSaved}
    />,
  );
  return { view, onSaved, onClose };
}

describe('StatusSheet', () => {
  beforeEach(() => {
    mockedSet.mockClear();
  });

  it('saves a preset the moment it is tapped', async () => {
    const { view, onSaved } = renderSheet();
    const screen = await view;
    await fireEvent.press(screen.getByText('Mekar'));
    await act(async () => {});
    expect(mockedSet).toHaveBeenCalledWith('u1', 'Mekar');
    expect(onSaved).toHaveBeenCalledWith('Mekar');
  });

  it('shows no text field or Spara until Egen status is opened', async () => {
    const screen = await renderSheet().view;
    expect(screen.queryByText('Spara')).toBeNull();
    await fireEvent.press(screen.getByText('Egen status'));
    expect(screen.getByText('Spara')).toBeTruthy();
  });

  it('saves a custom status with Spara', async () => {
    const { view, onSaved } = renderSheet();
    const screen = await view;
    await fireEvent.press(screen.getByText('Egen status'));
    await fireEvent.changeText(screen.getByLabelText('Egen status'), 'Kör runt');
    await fireEvent.press(screen.getByText('Spara'));
    await act(async () => {});
    expect(mockedSet).toHaveBeenCalledWith('u1', 'Kör runt');
    expect(onSaved).toHaveBeenCalledWith('Kör runt');
  });

  it('opens on the text field when the current status is custom', async () => {
    const screen = await renderSheet({ current: 'Kör runt' }).view;
    expect(screen.getByText('Spara')).toBeTruthy();
  });
});
