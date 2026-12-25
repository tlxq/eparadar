import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import type { Visibility } from '@/lib/hide-timer';
import { MapTopBar } from '@/features/map/components/map-top-bar';

const mockOnMe = jest.fn();
const mockPush = jest.fn();
let mockMeetups: { id: string; title: string; starts_at: string }[] | undefined = [];
let mockFailed = false;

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
  useMeetups: () => ({ data: mockMeetups, isError: mockFailed, isLoading: false }),
}));

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

async function renderTop(visibility: Visibility) {
  return render(<MapTopBar top={0} visibility={visibility} meOpen={false} onMe={mockOnMe} />);
}

describe('MapTopBar ghost button', () => {
  it('says you are visible and opens the me menu', async () => {
    mockMeetups = [];
    const view = await renderTop('visible');
    expect(view.getByLabelText('Du är synlig')).toBeTruthy();
    await fireEvent.press(view.getByTestId('ghost-button'));
    expect(mockOnMe).toHaveBeenCalled();
  });

  it('says you are hidden while hidden', async () => {
    mockMeetups = [];
    const view = await renderTop('hidden');
    expect(view.getByLabelText('Du är gömd')).toBeTruthy();
  });
});

describe('MapTopBar meetups button', () => {
  it('shows the upcoming count and lists the meetups', async () => {
    mockMeetups = [
      { id: 'a', title: 'Korvgrillning', starts_at: hoursFromNow(5) },
      { id: 'b', title: 'Gammalt', starts_at: hoursFromNow(-30) },
    ];
    const view = await renderTop('visible');
    await fireEvent.press(view.getByTestId('meetups-button'));
    expect(view.getByText('Korvgrillning')).toBeTruthy();
    expect(view.queryByText('Gammalt')).toBeNull();
    await fireEvent.press(view.getByText('Korvgrillning'));
    expect(mockPush).toHaveBeenCalledWith('/meetups/a');
  });

  it('says the meetups could not load instead of saying there are none', async () => {
    mockMeetups = undefined;
    mockFailed = true;
    const view = await renderTop('visible');
    await fireEvent.press(view.getByTestId('meetups-button'));
    expect(view.queryByText('Inga kommande häng')).toBeNull();
    expect(view.getByText(/Kunde inte ladda hängen/)).toBeTruthy();
    mockFailed = false;
  });

  it('goes to all meetups', async () => {
    mockMeetups = [];
    const view = await renderTop('visible');
    await fireEvent.press(view.getByTestId('meetups-button'));
    expect(view.getByText('Inga kommande häng')).toBeTruthy();
    await fireEvent.press(view.getByText('Alla häng'));
    expect(mockPush).toHaveBeenCalledWith('/meetups');
  });

  it('makes no claim while it is not known and keeps its own test ids', async () => {
    mockMeetups = [];
    mockOnMe.mockClear();
    const view = await renderTop('unknown');
    expect(view.getByLabelText('Vi vet inte än om du syns')).toBeTruthy();
    expect(view.queryByLabelText('Du är gömd')).toBeNull();
    expect(view.queryByLabelText('Du är synlig')).toBeNull();
    expect(view.queryByTestId('ghost-button')).toBeNull();
    expect(view.queryByTestId('ghost-icon-on')).toBeNull();
    expect(view.queryByTestId('ghost-icon-off')).toBeNull();
    expect(view.getByTestId('ghost-icon-unknown')).toBeTruthy();
    await fireEvent.press(view.getByTestId('ghost-button-unknown'));
    expect(mockOnMe).toHaveBeenCalled();
  });
});
