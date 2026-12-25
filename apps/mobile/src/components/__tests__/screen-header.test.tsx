import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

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

type Host = { parent: Host | null; props: { pointerEvents?: string } };

describe('ScreenHeader touches', () => {
  function pointerEventsAbove(node: Host) {
    const found: (string | undefined)[] = [];
    for (let current = node.parent; current; current = current.parent) {
      found.push(current.props.pointerEvents);
    }
    return found;
  }

  it('lets touches through the overlay and the wrappers to the list', async () => {
    const view = await render(
      <ScreenHeader
        root
        title="Flöde"
        scrollY={{ value: 0 } as never}
        actions={<Text>action</Text>}
      />,
    );
    const above = pointerEventsAbove(view.getByText('action')).filter(Boolean);
    expect(above.length).toBeGreaterThan(0);
    expect(above.every((value) => value === 'box-none')).toBe(true);
    expect(view.getByTestId('screen-header').props.pointerEvents).toBe('box-none');
  });

  it('keeps the title from taking touches', async () => {
    const view = await render(<ScreenHeader root title="Flöde" scrollY={{ value: 0 } as never} />);
    expect(pointerEventsAbove(view.getByRole('header')).find(Boolean)).toBe('none');
  });

  it('reports the measured height of the whole header', async () => {
    const onHeight = jest.fn();
    const view = await render(
      <ScreenHeader root title="Flöde" scrollY={{ value: 0 } as never} onHeight={onHeight} />,
    );
    await fireEvent(view.getByTestId('screen-header'), 'layout', {
      nativeEvent: { layout: { height: 72 } },
    });
    expect(onHeight).toHaveBeenCalledWith(72);
  });
});

describe('ScreenHeaderSpacer', () => {
  it('holds the room of the title until the header is measured, hidden from the screen reader', async () => {
    const view = await render(<ScreenHeaderSpacer title="Flöde" hasActions />);
    expect(view.queryByText('Flöde')).toBeNull();
    expect(view.getByText('Flöde', { includeHiddenElements: true })).toBeTruthy();
    expect(view.toJSON()!.props['aria-hidden']).toBe(true);
  });

  it('follows the measured height and no longer holds a copy of the title', async () => {
    const view = await render(<ScreenHeaderSpacer title="Flöde" hasActions height={72} />);
    expect(view.queryByText('Flöde', { includeHiddenElements: true })).toBeNull();
    expect(StyleSheet.flatten(view.toJSON()!.props.style).height).toBe(72);
  });
});
