import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import type { Meetup } from '@/features/meetups/api';
import { HangSheet } from '@/features/meetups/hang-sheet';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));

function meetup(id: string, startsAt: Date): Meetup {
  return {
    id,
    creator_id: 'u2',
    title: `Häng ${id}`,
    vibe: 'hang',
    lat: 59.3,
    lng: 18,
    starts_at: startsAt.toISOString(),
    description: null,
    interest_count: 0,
    here_now_count: 0,
  };
}

const soon = new Date();
soon.setHours(soon.getHours() + 1);
const week = new Date(Date.now() + 5 * 86_400_000);

const mockMeetups = {
  data: [meetup('invited', week), meetup('tonight', soon), meetup('later', week)],
  isPending: false,
  isError: false,
  refetch: jest.fn(),
};

jest.mock('@/features/meetups/hooks', () => ({
  useMeetups: () => mockMeetups,
  useMyMeetupInvites: () => ({ data: [{ meetup_id: 'invited', status: 'invited' }] }),
}));

describe('HangSheet', () => {
  it('lists invited häng first and picks one on press', async () => {
    const onPick = jest.fn();
    const screen = await render(<HangSheet visible onClose={() => {}} onPick={onPick} />);
    expect(screen.getByText('Inbjuden')).toBeTruthy();
    expect(screen.getByText('Senare')).toBeTruthy();
    fireEvent.press(screen.getByText('Häng invited'));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'invited' }));
  });
});
