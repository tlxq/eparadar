import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Platform } from 'react-native';

const mockCreate = jest.fn<(event: unknown) => Promise<unknown>>();
const mockToast = jest.fn();
const mockPermission = jest.fn<() => Promise<{ granted: boolean }>>();

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('expo-calendar/legacy', () => ({
  createEventInCalendarAsync: (event: unknown) => mockCreate(event),
  requestCalendarPermissionsAsync: () => mockPermission(),
}));
jest.mock('@/store/toast', () => ({ showToast: (toast: unknown) => mockToast(toast) }));

import { AddToCalendarRow } from '@/features/meetups/add-to-calendar-row';

const meetup = {
  title: 'Bilträff vid Tanto',
  starts_at: '2030-01-01T18:00:00.000Z',
  lat: 59.3,
  lng: 18,
};

function setIosVersion(version: number) {
  Object.defineProperty(Platform, 'Version', { value: version, configurable: true });
}

describe('AddToCalendarRow', () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockToast.mockReset();
    mockPermission.mockReset();
    setIosVersion(18);
  });

  it('opens the calendar with the häng filled in, without asking for access', async () => {
    mockCreate.mockResolvedValue({ action: 'saved' });
    const screen = await render(<AddToCalendarRow meetup={meetup} />);
    await fireEvent.press(screen.getByText('Lägg till i kalendern'));
    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
    expect(mockCreate).toHaveBeenCalledWith({
      title: 'Bilträff vid Tanto',
      startDate: new Date('2030-01-01T18:00:00.000Z'),
      endDate: new Date('2030-01-01T21:00:00.000Z'),
      location: '59.3, 18',
    });
    expect(mockPermission).not.toHaveBeenCalled();
    expect(mockToast).not.toHaveBeenCalled();
  });

  it('asks for access on iOS 16 and stops when it is refused', async () => {
    setIosVersion(16);
    mockPermission.mockResolvedValue({ granted: false });
    const screen = await render(<AddToCalendarRow meetup={meetup} />);
    await fireEvent.press(screen.getByText('Lägg till i kalendern'));
    await waitFor(() => expect(mockToast).toHaveBeenCalledTimes(1));
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('says so when the calendar cannot open', async () => {
    mockCreate.mockRejectedValue(new Error('no'));
    const screen = await render(<AddToCalendarRow meetup={meetup} />);
    await fireEvent.press(screen.getByText('Lägg till i kalendern'));
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith({
        tone: 'error',
        message: 'Kunde inte lägga till i kalendern. Testa igen.',
      }),
    );
  });
});
