import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { StyleSheet, View } from 'react-native';

import { TabBar } from '@/components/tab-bar';

function props(index: number): BottomTabBarProps {
  const routes = [
    { key: 'a', name: 'a' },
    { key: 'b', name: 'b' },
  ];
  return {
    state: { index, routes },
    descriptors: {
      a: { options: { title: 'A', tabBarIcon: () => <View testID="icon-a" /> } },
      b: { options: { title: 'B', tabBarIcon: () => <View testID="icon-b" /> } },
    },
    navigation: { emit: jest.fn(() => ({ defaultPrevented: false })), navigate: jest.fn() },
  } as unknown as BottomTabBarProps;
}

function pillStyle(view: Awaited<ReturnType<typeof render>>, id: string) {
  return StyleSheet.flatten(view.getByTestId(id).parent?.props.style);
}

describe('TabBar', () => {
  it('gives every pill a background and a radius of half its height', async () => {
    const view = await render(<TabBar {...props(0)} />);
    const active = pillStyle(view, 'icon-a');
    const idle = pillStyle(view, 'icon-b');

    expect(active.backgroundColor).not.toBe('transparent');
    expect(idle.backgroundColor).toBe('transparent');
    expect(active.borderRadius).toBe((active.height as number) / 2);
    expect(idle.borderRadius).toBe(active.borderRadius);
  });

  it('marks the focused tab as selected', async () => {
    const view = await render(<TabBar {...props(1)} />);
    expect(view.getByTestId('tab-b').props.accessibilityState).toEqual({ selected: true });
    expect(view.getByTestId('tab-a').props.accessibilityState).toEqual({ selected: false });
  });
});
