import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { MapButton } from '@/components/map-button';
import { Popover } from '@/components/popover';
import { Colors, MapControl } from '@/constants/theme';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

describe('MapButton', () => {
  it('is a round button of the shared size', async () => {
    const onPress = jest.fn();
    const view = await render(
      <MapButton icon="stack" accessibilityLabel="Lager" onPress={onPress} />,
    );
    const button = view.getByLabelText('Lager');
    const style = StyleSheet.flatten(button.props.style);
    expect(style.width).toBe(MapControl.size);
    expect(style.height).toBe(MapControl.size);
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('caps the badge and shows a label', async () => {
    const view = await render(
      <MapButton
        icon="stack"
        accessibilityLabel="Hang"
        badge={12}
        label="Etikett"
        onPress={jest.fn()}
      />,
    );
    expect(view.getByText('9+', { includeHiddenElements: true })).toBeTruthy();
    expect(
      StyleSheet.flatten(view.getByText('9+', { includeHiddenElements: true }).props.style).color,
    ).toBe(Colors.dark.onBadge);
    expect(view.getByText('Etikett')).toBeTruthy();
  });
});

describe('Popover', () => {
  it('renders nothing when closed and its children when open', async () => {
    const closed = await render(
      <Popover visible={false} onClose={jest.fn()} top={0} side="left" width={200} testID="p">
        <Text>Inne</Text>
      </Popover>,
    );
    expect(closed.queryByText('Inne')).toBeNull();
    const open = await render(
      <Popover visible onClose={jest.fn()} top={0} side="right" width={200} testID="q">
        <Text>Inne</Text>
      </Popover>,
    );
    expect(open.getByText('Inne')).toBeTruthy();
  });
});
