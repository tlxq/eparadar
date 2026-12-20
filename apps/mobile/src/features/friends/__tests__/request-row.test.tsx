import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { Friendship } from '@/features/friends/api';

const mockBlock = jest.fn<(userId: string, name: string | null) => Promise<boolean>>();
const mockReport = jest.fn();
let mockItems: { label: string; onPress: () => void }[] = [];

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/features/friends/hooks', () => ({
  useAcceptFriendRequest: () => ({ mutate: jest.fn(), isPending: false }),
  useDeclineFriendRequest: () => jest.fn(),
  useBlockUser: () => ({ mutateAsync: jest.fn() }),
}));
jest.mock('@/features/moderation/use-block-person', () => ({
  useBlockPerson: () => (userId: string, name: string | null) => mockBlock(userId, name),
}));
jest.mock('@/store/report-sheet', () => ({ openReport: (target: unknown) => mockReport(target) }));
jest.mock('@/components/dropdown-menu', () => ({
  DropdownButton: ({ items }: { items: { label: string; onPress: () => void }[] }): ReactNode => {
    mockItems = items;
    return null;
  },
}));

import { RequestRow } from '@/features/friends/components/friend-rows';

const request = {
  id: 'r1',
  requester: { id: 'stranger', display_name: 'Sam Test', username: 'sam', avatar_url: null },
} as unknown as Friendship;

describe('RequestRow', () => {
  beforeEach(() => {
    mockBlock.mockReset();
    mockReport.mockReset();
    mockItems = [];
  });

  it('keeps Acceptera and Neka and adds Rapportera and Blockera in the menu', async () => {
    const screen = await render(<RequestRow request={request} />);
    expect(screen.getByText('Acceptera')).toBeTruthy();
    expect(screen.getByText('Neka')).toBeTruthy();
    expect(mockItems.map((i) => i.label)).toEqual(['Rapportera', 'Blockera']);
  });

  it('blocks the requester through the shared block flow', async () => {
    mockBlock.mockResolvedValue(true);
    await render(<RequestRow request={request} />);
    mockItems[1].onPress();
    expect(mockBlock).toHaveBeenCalledWith('stranger', 'Sam Test');
  });

  it('reports the requester profile', async () => {
    await render(<RequestRow request={request} />);
    mockItems[0].onPress();
    expect(mockReport).toHaveBeenCalledWith({
      type: 'profile',
      id: 'stranger',
      userId: 'stranger',
      name: 'Sam Test',
    });
  });
});
