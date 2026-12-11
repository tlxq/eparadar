import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import { type Meetup } from '@/features/meetups/api';
import { MeetupRow } from '@/features/meetups/meetup-row';

const meetup: Meetup = {
  id: 'm1',
  creator_id: 'u1',
  title: 'Bilträff vid Tanto',
  vibe: 'hang',
  lat: 59.3,
  lng: 18,
  starts_at: new Date(Date.now() + 3_600_000).toISOString(),
  description: null,
  interest_count: 3,
  here_now_count: 0,
};

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

describe('MeetupRow', () => {
  it('shows the title and how many want to come, and opens on press', async () => {
    const onPress = jest.fn();
    const screen = await render(<MeetupRow meetup={meetup} onPress={onPress} />);
    expect(screen.getByText('Vill med · 3')).toBeTruthy();
    fireEvent.press(screen.getByText('Bilträff vid Tanto'));
    expect(onPress).toHaveBeenCalled();
  });

  it('shows no count when nobody has signed up', async () => {
    const screen = await render(
      <MeetupRow meetup={{ ...meetup, interest_count: 0 }} onPress={() => {}} />,
    );
    expect(screen.queryByText(/Vill med/)).toBeNull();
  });
});
