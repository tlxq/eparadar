import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { QueryWrapper } from '@/test-utils/query-client';

const mockPush = jest.fn();
const mockFind = jest.fn<(username: string) => Promise<{ id: string } | null>>();

jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/features/profile/hooks', () => ({
  useProfile: () => ({ data: { id: 'me', display_name: 'Kim', username: 'kim_t' } }),
}));
jest.mock('@/features/friends/components/polare-link-card', () => ({ PolareLinkCard: () => null }));
jest.mock('@/features/friends/polare-link', () => ({
  ...jest.requireActual<object>('@/features/friends/polare-link'),
  findPolare: (username: string) => mockFind(username),
}));

import { AddFriendPanel } from '@/features/friends/components/add-friend-panel';

async function search(text: string) {
  await render(
    <QueryWrapper>
      <AddFriendPanel />
    </QueryWrapper>,
  );
  await fireEvent.changeText(screen.getByLabelText('Användarnamn'), text);
  await fireEvent.press(screen.getByText('Sök'));
}

describe('AddFriendPanel', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockFind.mockReset();
  });

  it('opens the profile of the exact username', async () => {
    mockFind.mockResolvedValue({ id: 'p-2' });
    await search(' @Alex.B ');
    expect(mockFind).toHaveBeenCalledWith('alex.b');
    expect(mockPush).toHaveBeenCalledWith('/person/p-2');
  });

  it('says nobody has that name, without asking for a name that cannot exist', async () => {
    await search('a b');
    expect(await screen.findByText('Ingen med användarnamnet a b')).toBeTruthy();
    expect(mockFind).not.toHaveBeenCalled();
  });

  it('says nobody has that name when the search finds no one', async () => {
    mockFind.mockResolvedValue(null);
    await search('alex_b');
    expect(await screen.findByText('Ingen med användarnamnet alex_b')).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });
});
