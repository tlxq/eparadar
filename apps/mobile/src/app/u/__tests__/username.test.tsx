import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

const mockReplace = jest.fn();
const mockFind = jest.fn<(username: string) => Promise<unknown>>();

jest.mock('expo-router', () => ({
  Redirect: () => null,
  router: { replace: (href: string) => mockReplace(href) },
  useLocalSearchParams: () => ({ username: 'noah' }),
}));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/features/friends/api', () => ({
  findPolare: (username: string) => mockFind(username),
}));
jest.mock('@/features/friends/polare-link', () => ({
  isUsername: () => true,
  normalizeUsername: (value: string) => value,
}));

import { QueryWrapper } from '@/test-utils/query-client';
import PolareLinkScreen from '@/app/u/[username]';

describe('PolareLinkScreen', () => {
  beforeEach(() => {
    mockReplace.mockReset();
    mockFind.mockReset();
  });

  it('offers Sök igen, not Lägg till polare, when nobody has the name', async () => {
    mockFind.mockResolvedValue(null);
    const screen = await render(
      <QueryWrapper>
        <PolareLinkScreen />
      </QueryWrapper>,
    );
    expect(await screen.findByText('Ingen med användarnamnet noah')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Lägg till polare' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sök igen' }));
    expect(mockReplace).toHaveBeenCalledWith('/friends/add');
  });
});
