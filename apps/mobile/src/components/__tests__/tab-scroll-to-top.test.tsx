import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { Tabs, useScrollToTop } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { useRef } from 'react';
import { Text } from 'react-native';

import { TabBar } from '@/components/tab-bar';

const scrollTo = jest.fn();

function Scrolling({ name }: { name: string }) {
  const ref = useRef({
    scrollTo: (options: { y?: number; animated?: boolean }) => scrollTo(name, options),
  });
  useScrollToTop(ref);
  return <Text>{name}</Text>;
}

function setup() {
  return renderRouter(
    {
      _layout: () => (
        <Tabs tabBar={(props) => <TabBar {...props} />}>
          <Tabs.Screen name="a" options={{ title: 'A' }} />
          <Tabs.Screen name="b" options={{ title: 'B' }} />
        </Tabs>
      ),
      a: () => <Scrolling name="a" />,
      b: () => <Scrolling name="b" />,
    },
    { initialUrl: '/a' },
  );
}

async function flushFrame() {
  await act(async () => {
    jest.advanceTimersByTime(100);
  });
}

describe('tap on the active tab', () => {
  it('scrolls that screen to the top', async () => {
    scrollTo.mockClear();
    await setup();
    await fireEvent.press(screen.getByTestId('tab-a'));
    await flushFrame();
    expect(scrollTo).toHaveBeenCalledWith('a', { y: 0, animated: true });
  });

  it('does not scroll when it switches to another tab', async () => {
    scrollTo.mockClear();
    await setup();
    await fireEvent.press(screen.getByTestId('tab-b'));
    await flushFrame();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
