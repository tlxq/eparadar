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
    emitter: { emit: jest.fn(() => ({ defaultPrevented: false })) },
    navigateToTab: jest.fn(),
  } as unknown as BottomTabBarProps;
}

function iconBoxStyle(view: Awaited<ReturnType<typeof render>>, id: string) {
  return StyleSheet.flatten(view.getByTestId(id).parent?.props.style);
}

describe('TabBar', () => {
  it('shows the active tab by colour only, with no box behind the icon', async () => {
    const view = await render(<TabBar {...props(0)} />);
    expect(iconBoxStyle(view, 'icon-a').backgroundColor).toBeUndefined();
    expect(iconBoxStyle(view, 'icon-b').backgroundColor).toBeUndefined();
  });

  it('marks the focused tab as selected', async () => {
    const view = await render(<TabBar {...props(1)} />);
    expect(view.getByTestId('tab-b').props.accessibilityState).toEqual({ selected: true });
    expect(view.getByTestId('tab-a').props.accessibilityState).toEqual({ selected: false });
  });
});
