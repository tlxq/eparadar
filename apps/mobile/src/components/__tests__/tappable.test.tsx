import { describe, expect, it } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Tappable } from '@/components/tappable';

function layout(width: number, height: number) {
  return { nativeEvent: { layout: { x: 0, y: 0, width, height } } };
}

describe('Tappable hitSlop', () => {
  it('grows a small target to 48 dp on each axis', async () => {
    const view = await render(
      <Tappable testID="t" accessibilityLabel="Stäng">
        <Text>x</Text>
      </Tappable>,
    );
    await fireEvent(view.getByTestId('t'), 'layout', layout(24, 32));
    expect(view.getByTestId('t').props.hitSlop).toEqual({
      left: 12,
      right: 12,
      top: 8,
      bottom: 8,
    });
  });

  it('adds nothing to a target that is already 48 dp', async () => {
    const view = await render(
      <Tappable testID="t" accessibilityLabel="Rad">
        <Text>x</Text>
      </Tappable>,
    );
    await fireEvent(view.getByTestId('t'), 'layout', layout(320, 56));
    expect(view.getByTestId('t').props.hitSlop).toEqual({ left: 0, right: 0, top: 0, bottom: 0 });
  });

  it('keeps the hitSlop a caller passes', async () => {
    const view = await render(
      <Tappable testID="t" accessibilityLabel="Stäng" hitSlop={4}>
        <Text>x</Text>
      </Tappable>,
    );
    await fireEvent(view.getByTestId('t'), 'layout', layout(24, 24));
    expect(view.getByTestId('t').props.hitSlop).toBe(4);
  });
});
