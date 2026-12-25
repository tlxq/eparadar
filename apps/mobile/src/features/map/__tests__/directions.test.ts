import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { Linking, Platform } from 'react-native';

import { directionsUrls, openDirections, showWay } from '@/features/map/directions';
import { useToastStore } from '@/store/toast';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const place = { lat: 59.3293, lng: 18.0686 };

afterEach(() => {
  jest.restoreAllMocks();
  jest.mocked(Linking.openURL).mockReset();
  useToastStore.setState({ toast: null });
});

describe('directionsUrls', () => {
  it('builds a geo link with a web fallback on Android', () => {
    expect(directionsUrls(place, 'android')).toEqual([
      'geo:59.329300,18.068600?q=59.329300,18.068600',
      'https://www.google.com/maps/dir/?api=1&destination=59.329300,18.068600',
    ]);
  });

  it('builds an Apple Maps link on iOS', () => {
    expect(directionsUrls(place, 'ios')).toEqual([
      'https://maps.apple.com/?daddr=59.329300,18.068600&dirflg=d',
    ]);
  });

  it('builds the https link on the web', () => {
    expect(directionsUrls(place, 'web')).toEqual([
      'https://www.google.com/maps/dir/?api=1&destination=59.329300,18.068600',
    ]);
  });

  it.each([
    [NaN, 18],
    [59, Infinity],
    [91, 18],
    [-91, 18],
    [59, 181],
    [59, -181],
  ])('refuses %p, %p', (lat, lng) => {
    expect(directionsUrls({ lat, lng }, 'android')).toBeNull();
  });
});

describe('openDirections', () => {
  it('opens the first link on Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    expect(await openDirections(place)).toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('geo:59.329300,18.068600?q=59.329300,18.068600');
  });

  it('falls back to the web link when geo cannot be opened', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const open = jest
      .spyOn(Linking, 'openURL')
      .mockRejectedValueOnce(new Error('no app'))
      .mockResolvedValue(undefined);
    expect(await openDirections(place)).toBe(true);
    expect(open).toHaveBeenLastCalledWith(
      'https://www.google.com/maps/dir/?api=1&destination=59.329300,18.068600',
    );
  });

  it('opens nothing for bad numbers', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    expect(await openDirections({ lat: NaN, lng: 1 })).toBe(false);
    expect(open).not.toHaveBeenCalled();
  });
});

describe('showWay', () => {
  it('shows a toast and logs nothing when every link fails', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('59.3293,18.0686'));
    const logs = [
      jest.spyOn(console, 'error').mockImplementation(() => {}),
      jest.spyOn(console, 'warn').mockImplementation(() => {}),
      jest.spyOn(console, 'log').mockImplementation(() => {}),
    ];
    await showWay(async () => place);
    expect(useToastStore.getState().toast?.message).toBe('Kunde inte öppna kartappen.');
    logs.forEach((log) => expect(log).not.toHaveBeenCalled());
  });

  it('says the place is gone and opens nothing', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await showWay(async () => null);
    expect(open).not.toHaveBeenCalled();
    expect(useToastStore.getState().toast?.message).toBe('Platsen syns inte längre.');
  });

  it('opens nothing when the newest data cannot be read', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await showWay(async () => {
      throw new Error('offline');
    });
    expect(open).not.toHaveBeenCalled();
    expect(useToastStore.getState().toast?.tone).toBe('error');
  });
});
