import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import { MapTopBar } from '@/features/map/components/map-top-bar';

const mockToggleSharing = jest.fn(async (_value: boolean) => undefined);
const mockHide = jest.fn(async () => undefined);
const mockShow = jest.fn(async (_hiddenUntil: string | null) => undefined);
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

jest.mock('@/features/map/use-sharing-toggle', () => ({
  useSharingToggle: () => ({
    toggleSharing: mockToggleSharing,
    hide: mockHide,
    show: mockShow,
    busy: false,
  }),
}));

jest.mock('@/features/meetups/hooks', () => ({
  useMeetups: () => ({ data: mockMeetups }),
}));

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

async function renderTop(ghost: boolean, hiddenUntil: string | null = null) {
  return render(<MapTopBar top={0} ghost={ghost} hiddenUntil={hiddenUntil} />);
}

describe('MapTopBar ghost button', () => {
  it('opens a popover with the status while sharing', async () => {
    mockMeetups = [];
    const view = await renderTop(false);
    expect(view.queryByTestId('ghost-popover')).toBeNull();
    await fireEvent.press(view.getByTestId('ghost-button'));
    expect(view.getByTestId('ghost-popover')).toBeTruthy();
    expect(view.getByText('Delar din plats')).toBeTruthy();
  });

  it('hides me until I show myself on a long press', async () => {
    mockMeetups = [];
    const view = await renderTop(false);
    await fireEvent(view.getByTestId('ghost-button'), 'longPress');
    expect(mockToggleSharing).toHaveBeenCalledWith(false);
  });

  it('hides me from the popover', async () => {
    mockMeetups = [];
    const view = await renderTop(false);
    await fireEvent.press(view.getByTestId('ghost-button'));
    await fireEvent.press(view.getAllByLabelText('Göm dig').at(-1)!);
    expect(mockHide).toHaveBeenCalled();
  });

  it('says Visa dig while hidden and shows me again from the popover', async () => {
    mockMeetups = [];
    const view = await renderTop(true);
    expect(view.getByLabelText('Visa dig')).toBeTruthy();
    await fireEvent.press(view.getByTestId('ghost-button'));
    await fireEvent.press(view.getAllByLabelText('Visa dig').at(-1)!);
    expect(mockShow).toHaveBeenCalledWith(null);
  });

  it('says until when the hide ends and shows me again early', async () => {
    mockMeetups = [];
    const until = hoursFromNow(3);
    const view = await renderTop(true, until);
    await fireEvent.press(view.getByTestId('ghost-button'));
    expect(view.getByText(/^Gömd till \d{2}:\d{2}$/)).toBeTruthy();
    await fireEvent.press(view.getAllByLabelText('Visa dig').at(-1)!);
    expect(mockShow).toHaveBeenCalledWith(until);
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
