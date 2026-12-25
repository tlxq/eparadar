import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Spacing, Typography } from '@/constants/theme';
import { ScreenHeader } from '@/components/screen-header';

type StyleFn = () => Record<string, unknown>;
type Reaction = { prepare: () => boolean; react: (now: boolean, before: boolean | null) => void };

const mockMotion = { reduced: false };
const mockStyles: StyleFn[] = [];
const mockReactions: Reaction[] = [];

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/hooks/use-motion', () => ({
  useMotion: () => ({ reduced: mockMotion.reduced, timing: () => ({}) }),
}));
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const { useRef } = jest.requireActual<typeof import('react')>('react');
  return {
    __esModule: true,
    default: { View },
    interpolate: (value: number, input: number[], output: number[]) => {
      const ratio = Math.min(Math.max((value - input[0]) / (input[1] - input[0]), 0), 1);
      return output[0] + ratio * (output[1] - output[0]);
    },
    runOnJS: (fn: unknown) => fn,
    useSharedValue: (value: number) => useRef({ value }).current,
    useAnimatedStyle: (fn: StyleFn) => {
      mockStyles.push(fn);
      return {};
    },
    useAnimatedReaction: (prepare: Reaction['prepare'], react: Reaction['react']) => {
      mockReactions.push({ prepare, react });
    },
    useDerivedValue: (compute: () => unknown) => ({
      get value() {
        return compute();
      },
    }),
    withTiming: (value: number) => value,
  };
});

const OVERLAY = 120;
const TITLE = 40;
const ROW = 44;
const ACTIONS = 44;
const COMPACT_SCALE = Typography.subtitle.fontSize / Typography.title.fontSize;
const COMPACT_HEIGHT = Spacing.two + Math.max(TITLE * COMPACT_SCALE, ACTIONS) + Spacing.one;

beforeEach(() => {
  mockStyles.length = 0;
  mockReactions.length = 0;
  mockMotion.reduced = false;
});

async function setup(scrollY: number, withActions = true) {
  const scroll = { value: scrollY };
  const element = (actions: boolean) => (
    <ScreenHeader
      root
      title="Flöde"
      scrollY={scroll as never}
      actions={actions ? <Text>action</Text> : undefined}
    />
  );
  const view = await render(element(withActions));
  const layout = (node: Parameters<typeof fireEvent>[0], height: number) =>
    fireEvent(node, 'layout', { nativeEvent: { layout: { height } } });
  await layout(view.getByTestId('screen-header'), OVERLAY);
  const title = view.getByRole('header');
  await layout(title, TITLE);
  await layout(title.parent!.parent!, ROW);
  if (withActions) await layout(view.getByText('action').parent!, ACTIONS);
  return { view, scroll, layout, element };
}

function styleFns() {
  const [overlay, fill, row, title] = mockStyles.slice(-4);
  return { overlay, fill, row, title };
}

function onlyTransformAndOpacity(style: Record<string, unknown>) {
  return Object.keys(style).every((key) => key === 'transform' || key === 'opacity');
}

describe('ScreenHeader scroll-driven styles', () => {
  it('animates only transform and opacity at every scroll position', async () => {
    const { scroll } = await setup(0);
    const fns = styleFns();
    for (const y of [-60, 0, 1, 20, 60, 500]) {
      scroll.value = y;
      for (const fn of Object.values(fns)) expect(onlyTransformAndOpacity(fn())).toBe(true);
    }
  });

  it('ends at the compact bar height with the title at the subtitle size', async () => {
    const { scroll } = await setup(0);
    const { fill, title } = styleFns();
    scroll.value = 10000;
    const slide = (fill().transform as { translateY: number }[])[0].translateY;
    expect(OVERLAY + slide).toBe(COMPACT_HEIGHT);
    const scale = (title().transform as { scale: number }[])[0].scale;
    expect(scale).toBeCloseTo(COMPACT_SCALE);
  });

  it('is at rest at the top', async () => {
    const { scroll } = await setup(0);
    const fns = styleFns();
    scroll.value = 0;
    expect(fns.fill().opacity).toBe(0);
    expect((fns.fill().transform as { translateY: number }[])[0].translateY).toBeCloseTo(0);
  });

  it('sizes the bar from the actions that are there, not from the ones that left', async () => {
    const { scroll, view, element } = await setup(0);
    await view.rerender(element(false));
    const { fill } = styleFns();
    scroll.value = 10000;
    const compactWithoutActions = Spacing.two + TITLE * COMPACT_SCALE + Spacing.one;
    const slide = (fill().transform as { translateY: number }[])[0].translateY;
    expect(OVERLAY + slide).toBeCloseTo(compactWithoutActions);
  });
});

describe('ScreenHeader with reduced motion', () => {
  it('fades the fill and neither slides nor scales anything', async () => {
    mockMotion.reduced = true;
    const { scroll } = await setup(0);
    const { fill, row, title } = styleFns();
    scroll.value = 10000;
    expect(fill()).toEqual({ opacity: 1 });
    expect(row()).toEqual({});
    expect(title()).toEqual({});
    scroll.value = 0;
    expect(fill()).toEqual({ opacity: 0 });
  });
});

describe('ScreenHeader touches by state', () => {
  async function flip(compact: boolean) {
    const reaction = mockReactions[mockReactions.length - 1];
    await act(async () => reaction.react(compact, !compact));
  }

  it('lets touches on the title through to the list while large', async () => {
    const { view } = await setup(0);
    expect(
      view.getByTestId('screen-header-fill', { includeHiddenElements: true }).props.pointerEvents,
    ).toBe('none');
    expect(view.getByTestId('screen-header').props.pointerEvents).toBe('box-none');
  });

  it('turns on only when the scroll has made the bar compact', async () => {
    const { view, scroll } = await setup(0);
    const reaction = mockReactions[mockReactions.length - 1];
    scroll.value = 10000;
    expect(reaction.prepare()).toBe(true);
    scroll.value = 0;
    expect(reaction.prepare()).toBe(false);
    await flip(true);
    expect(
      view.getByTestId('screen-header-fill', { includeHiddenElements: true }).props.pointerEvents,
    ).toBe('auto');
    await flip(false);
    expect(
      view.getByTestId('screen-header-fill', { includeHiddenElements: true }).props.pointerEvents,
    ).toBe('none');
  });

  it('hides the touch-taking fill from screen readers and keeps the action buttons reachable', async () => {
    const { view } = await setup(0);
    await flip(true);
    expect(
      view.getByTestId('screen-header-fill', { includeHiddenElements: true }).props['aria-hidden'],
    ).toBe(true);
    expect(view.getByText('action')).toBeTruthy();
    expect(view.getByRole('header').props.children).toBe('Flöde');
  });
});
