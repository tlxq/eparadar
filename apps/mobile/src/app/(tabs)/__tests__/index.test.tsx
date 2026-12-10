import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { Platform } from 'react-native';

jest.mock('expo-router', () => {
  const { Text } = require('react-native');
  return { Redirect: ({ href }: { href: string }) => <Text>{`redirect:${href}`}</Text> };
});

const mockTakeWebReturn = jest.fn<() => string | null>();
jest.mock('@/lib/web-return', () => ({ takeWebReturn: () => mockTakeWebReturn() }));

import TabsIndex from '@/app/(tabs)/index';

function onWeb() {
  Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
}

describe('tabs index', () => {
  it('opens on the map', async () => {
    const screen = await render(<TabsIndex />);
    expect(screen.getByText('redirect:/karta')).toBeTruthy();
  });

  it('opens on Profil on the web', async () => {
    const os = Platform.OS;
    onWeb();
    mockTakeWebReturn.mockReturnValue(null);
    const screen = await render(<TabsIndex />);
    expect(screen.getByText('redirect:/profile')).toBeTruthy();
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
  });

  it('returns on the web to the page opened before sign-in', async () => {
    const os = Platform.OS;
    onWeb();
    mockTakeWebReturn.mockReturnValue('/delete-account');
    const screen = await render(<TabsIndex />);
    expect(screen.getByText('redirect:/delete-account')).toBeTruthy();
    Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
  });
});
