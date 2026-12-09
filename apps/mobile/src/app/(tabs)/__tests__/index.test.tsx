import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

jest.mock('expo-router', () => {
  const { Text } = require('react-native');
  return { Redirect: ({ href }: { href: string }) => <Text>{`redirect:${href}`}</Text> };
});

import TabsIndex from '@/app/(tabs)/index';

describe('tabs index', () => {
  it('opens on the map', async () => {
    const screen = await render(<TabsIndex />);
    expect(screen.getByText('redirect:/karta')).toBeTruthy();
  });
});
