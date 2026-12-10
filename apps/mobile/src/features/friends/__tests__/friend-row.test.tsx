import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

import type { Friendship } from '@/features/friends/api';

const mockLocations = jest.fn<() => { data: unknown }>();

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'dark' }));
jest.mock('@/features/map/hooks', () => ({ useFriendLocations: () => mockLocations() }));
jest.mock('@/features/chat/use-start-chat', () => ({
  useStartChat: () => ({ startChat: jest.fn(), busy: false }),
}));
jest.mock('@/features/friends/use-undoable-removal', () => ({
  useUndoableRemoval: () => jest.fn(),
}));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  useModerationItems: () => () => [],
}));
jest.mock('@/store/person-sheet', () => ({ openPerson: jest.fn() }));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/components/dropdown-menu', () => ({ DropdownButton: () => null }));
jest.mock('@/features/friends/hooks', () => ({
  useAcceptFriendRequest: () => jest.fn(),
  useDeclineFriendRequest: () => jest.fn(),
}));

import { FriendRow } from '@/features/friends/components/friend-rows';

const friendship = {
  id: 'f1',
  requester_id: 'me',
  addressee_id: 'kim',
  requester: { id: 'me', display_name: 'Me', username: 'me', avatar_url: null },
  addressee: { id: 'kim', display_name: 'Kim Test', username: 'kim', avatar_url: null },
} as unknown as Friendship;

function location(overrides: Record<string, unknown> = {}) {
  return { user_id: 'kim', sharing_enabled: true, sharing_until: null, ...overrides };
}

describe('FriendRow', () => {
  beforeEach(() => {
    mockLocations.mockReset();
  });

  it('says "På kartan" for a friend who shares now', async () => {
    mockLocations.mockReturnValue({ data: [location()] });
    const screen = await render(<FriendRow friendship={friendship} myUserId="me" />);
    expect(screen.getByText('På kartan')).toBeTruthy();
    expect(screen.getByLabelText('Kim Test, På kartan')).toBeTruthy();
  });

  it('shows nothing extra for a friend who does not share', async () => {
    mockLocations.mockReturnValue({ data: [location({ user_id: 'other' })] });
    const screen = await render(<FriendRow friendship={friendship} myUserId="me" />);
    expect(screen.queryByText('På kartan')).toBeNull();
    expect(screen.getByLabelText('Kim Test')).toBeTruthy();
  });

  it('shows nothing when the sharing time has passed', async () => {
    mockLocations.mockReturnValue({
      data: [location({ sharing_until: new Date(Date.now() - 60000).toISOString() })],
    });
    const screen = await render(<FriendRow friendship={friendship} myUserId="me" />);
    expect(screen.queryByText('På kartan')).toBeNull();
  });
});
