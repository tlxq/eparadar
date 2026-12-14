import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

const mockMembers = jest.fn<() => { data: unknown }>();
const mockFriends = jest.fn<() => { data: unknown }>();
const mockOutgoing = jest.fn<() => { data: unknown }>();
const mockSend = jest.fn();

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'dark' }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/store/person-sheet', () => ({ openProfile: jest.fn() }));
jest.mock('@/features/moderation/admin', () => ({ useNewMembers: () => mockMembers() }));
jest.mock('@/features/friends/hooks', () => ({
  useFriends: () => mockFriends(),
  useOutgoingRequests: () => mockOutgoing(),
  useSendFriendRequest: () => ({ mutate: mockSend, isPending: false, isSuccess: false }),
}));

import { NewMembers } from '@/features/moderation/new-members';

const now = new Date().toISOString();

function member(id: string, name: string) {
  return { id, username: id, display_name: name, avatar_url: null, created_at: now };
}

describe('NewMembers', () => {
  beforeEach(() => {
    mockSend.mockReset();
    mockMembers.mockReturnValue({
      data: [
        member('me', 'Admin'),
        member('kim', 'Kim Test'),
        member('alex', 'Alex Test'),
        member('sam', 'Sam Test'),
      ],
    });
    mockFriends.mockReturnValue({
      data: [
        {
          requester_id: 'me',
          addressee_id: 'alex',
          requester: { id: 'me' },
          addressee: { id: 'alex' },
        },
      ],
    });
    mockOutgoing.mockReturnValue({ data: [{ requester_id: 'me', addressee_id: 'sam' }] });
  });

  it('lists new members newest first without yourself', async () => {
    const screen = await render(<NewMembers />);
    expect(screen.getByText('Kim Test')).toBeTruthy();
    expect(screen.queryByText('Admin')).toBeNull();
    expect(screen.getByText('@kim · nu')).toBeTruthy();
  });

  it('shows Polare for a friend and Förfrågan skickad for a pending request', async () => {
    const screen = await render(<NewMembers />);
    expect(screen.getByText('Polare')).toBeTruthy();
    expect(screen.getByText('Förfrågan skickad')).toBeTruthy();
    expect(screen.getAllByText('Lägg till')).toHaveLength(1);
    expect(screen.getByLabelText('Lägg till Kim Test som polare')).toBeTruthy();
  });

  it('sends a friend request on a tap', async () => {
    const screen = await render(<NewMembers />);
    fireEvent.press(screen.getByText('Lägg till'));
    expect(mockSend).toHaveBeenCalledWith({ userId: 'kim', name: 'Kim Test' });
  });

  it('says so when nobody new has joined', async () => {
    mockMembers.mockReturnValue({ data: [member('me', 'Admin')] });
    const screen = await render(<NewMembers />);
    expect(screen.getByText('Inga nya medlemmar än.')).toBeTruthy();
  });
});
