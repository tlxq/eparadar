import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import type { Friendship } from '@/features/friends/api';

const mockLocations = jest.fn<() => { data: unknown }>();
const mockOpenProfile = jest.fn();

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
jest.mock('@/store/person-sheet', () => ({
  openProfile: (id: string) => mockOpenProfile(id),
}));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/components/dropdown-menu', () => ({ DropdownButton: () => null }));
jest.mock('@/features/friends/hooks', () => ({
  useAcceptFriendRequest: () => jest.fn(),
  useDeclineFriendRequest: () => jest.fn(),
}));

import { FriendRow, OutgoingRequestRow } from '@/features/friends/components/friend-rows';

const friendship = {
  id: 'f1',
  requester_id: 'me',
  addressee_id: 'kim',
  requester: { id: 'me', display_name: 'Me', username: 'me', avatar_url: null },
  addressee: { id: 'kim', display_name: 'Kim Test', username: 'kim', avatar_url: null },
} as unknown as Friendship;

function location(user_id = 'kim') {
  return { user_id };
}

describe('FriendRow', () => {
  beforeEach(() => {
    mockLocations.mockReset();
    mockOpenProfile.mockReset();
  });

  it('opens the profile on a tap', async () => {
    mockLocations.mockReturnValue({ data: [] });
    const screen = await render(<FriendRow friendship={friendship} myUserId="me" />);
    fireEvent.press(screen.getByLabelText('Kim Test'));
    expect(mockOpenProfile).toHaveBeenCalledWith('kim');
  });

  it('says "På kartan" for a friend who shares now', async () => {
    mockLocations.mockReturnValue({ data: [location()] });
    const screen = await render(<FriendRow friendship={friendship} myUserId="me" />);
    expect(screen.getByText('På kartan')).toBeTruthy();
    expect(screen.getByLabelText('Kim Test, På kartan')).toBeTruthy();
  });

  it('shows nothing extra for a friend who does not share', async () => {
    mockLocations.mockReturnValue({ data: [location('other')] });
    const screen = await render(<FriendRow friendship={friendship} myUserId="me" />);
    expect(screen.queryByText('På kartan')).toBeNull();
    expect(screen.getByLabelText('Kim Test')).toBeTruthy();
  });

  it('opens the profile of someone you have asked', async () => {
    const outgoing = {
      id: 'o1',
      addressee: { id: 'kim', display_name: 'Kim Test', username: 'kim', avatar_url: null },
    } as unknown as Friendship;
    const screen = await render(<OutgoingRequestRow request={outgoing} myUserId="me" />);
    fireEvent.press(screen.getByLabelText('Kim Test'));
    expect(mockOpenProfile).toHaveBeenCalledWith('kim');
  });
});
