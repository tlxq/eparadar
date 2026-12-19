import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import { MapTopBar } from '@/features/map/components/map-top-bar';

const mockOnMe = jest.fn();
const mockPush = jest.fn();
let mockMeetups: { id: string; title: string; starts_at: string }[] = [];

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
}));

jest.mock('expo-router', () => ({
  router: { push: (path: string) => mockPush(path) },
}));

jest.mock('@/features/meetups/hooks', () => ({
  useMeetups: () => ({ data: mockMeetups }),
}));

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

async function renderTop(ghost: boolean) {
  return render(<MapTopBar top={0} ghost={ghost} meOpen={false} onMe={mockOnMe} />);
}

describe('MapTopBar ghost button', () => {
  it('says you are visible and opens the me menu', async () => {
    mockMeetups = [];
    const view = await renderTop(false);
    expect(view.getByLabelText('Du är synlig')).toBeTruthy();
    await fireEvent.press(view.getByTestId('ghost-button'));
    expect(mockOnMe).toHaveBeenCalled();
  });

  it('says you are hidden while hidden', async () => {
    mockMeetups = [];
    const view = await renderTop(true);
    expect(view.getByLabelText('Du är gömd')).toBeTruthy();
  });
});

describe('MapTopBar meetups button', () => {
  it('shows the upcoming count and lists the meetups', async () => {
    mockMeetups = [
      { id: 'a', title: 'Korvgrillning', starts_at: hoursFromNow(5) },
      { id: 'b', title: 'Gammalt', starts_at: hoursFromNow(-30) },
    ];
    const view = await renderTop(false);
    await fireEvent.press(view.getByTestId('meetups-button'));
    expect(view.getByText('Korvgrillning')).toBeTruthy();
    expect(view.queryByText('Gammalt')).toBeNull();
    await fireEvent.press(view.getByText('Korvgrillning'));
    expect(mockPush).toHaveBeenCalledWith('/meetups/a');
  });

  it('goes to all meetups', async () => {
    mockMeetups = [];
    const view = await renderTop(false);
    await fireEvent.press(view.getByTestId('meetups-button'));
    expect(view.getByText('Inga kommande häng')).toBeTruthy();
    await fireEvent.press(view.getByText('Alla häng'));
    expect(mockPush).toHaveBeenCalledWith('/meetups');
  });
});
