import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ActionSheet } from '@/components/action-sheet';
import { Sheet } from '@/components/sheet';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 34 },
};

function inSafeArea(ui: ReactElement) {
  return <SafeAreaProvider initialMetrics={metrics}>{ui}</SafeAreaProvider>;
}

describe('Sheet', () => {
  it('closes when the dim background is tapped, which screen readers skip', async () => {
    const onClose = jest.fn();
    const view = await render(
      inSafeArea(
        <Sheet visible onClose={onClose}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    expect(view.getByText('Innehåll')).toBeTruthy();
    const backdrop = view.getByTestId('sheet-backdrop', { includeHiddenElements: true });
    expect(backdrop.props.accessible).toBe(false);
    expect(backdrop.props.importantForAccessibility).toBe('no');
    await fireEvent.press(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows nothing when hidden', async () => {
    const view = await render(
      inSafeArea(
        <Sheet visible={false} onClose={() => {}}>
          <Text>Innehåll</Text>
        </Sheet>,
      ),
    );
    expect(view.queryByText('Innehåll')).toBeNull();
  });
});

describe('ActionSheet', () => {
  it('closes before it runs the action', async () => {
    jest.useFakeTimers();
    const calls: string[] = [];
    const view = await render(
      inSafeArea(
        <ActionSheet
          visible
          onClose={() => calls.push('close')}
          actions={[
            { label: 'Ta bild', icon: 'camera-outline', onPress: () => calls.push('pick') },
          ]}
        />,
      ),
    );
    await fireEvent.press(view.getByText('Ta bild'));
    await act(() => jest.runAllTimers());
    expect(calls).toEqual(['close', 'pick']);
    jest.useRealTimers();
  });

  it('names each action by its label alone, with the hint read after it', async () => {
    const view = await render(
      inSafeArea(
        <ActionSheet
          visible
          onClose={() => {}}
          actions={[
            {
              label: 'Varning',
              hint: 'Vägarbete, halka, gropar',
              icon: 'warning-outline',
              onPress: () => {},
            },
          ]}
        />,
      ),
    );
    const action = view.getByLabelText('Varning', { exact: true });
    expect(action.props.accessibilityHint).toBe('Vägarbete, halka, gropar');
  });
});
