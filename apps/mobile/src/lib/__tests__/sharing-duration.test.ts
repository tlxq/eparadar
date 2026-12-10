import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { choose } from '@/lib/choose';
import { chooseSharingUntil, isSharingNow, sharingEndText } from '@/lib/sharing-duration';
import { useChooseStore } from '@/store/choose';

const NOW = new Date('2026-12-09T12:00:00Z').getTime();

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  useChooseStore.setState({ request: null, visible: false });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('isSharingNow', () => {
  it('is off in ghost mode', () => {
    expect(isSharingNow({ sharing_enabled: false, sharing_until: null }, NOW)).toBe(false);
  });

  it('is on until you turn it off', () => {
    expect(isSharingNow({ sharing_enabled: true, sharing_until: null }, NOW)).toBe(true);
  });

  it('ends at the chosen time', () => {
    const until = new Date(NOW + 1000).toISOString();
    expect(isSharingNow({ sharing_enabled: true, sharing_until: until }, NOW)).toBe(true);
    expect(isSharingNow({ sharing_enabled: true, sharing_until: until }, NOW + 1000)).toBe(false);
  });
});

describe('sharingEndText', () => {
  it('has no text without an end time', () => {
    expect(sharingEndText(null)).toBeNull();
  });
});

describe('chooseSharingUntil', () => {
  it('offers 1 hour, 8 hours and until you turn it off', async () => {
    const pick = chooseSharingUntil();
    const request = useChooseStore.getState().request;
    expect(request?.title).toBe('Hur länge vill du dela?');
    expect(request?.options.map((option) => option.label)).toEqual([
      '1 timme',
      '8 timmar',
      'Tills jag slutar dela',
    ]);
    useChooseStore.getState().answer(0);
    expect(await pick).toBe(new Date(NOW + 60 * 60 * 1000).toISOString());
  });

  it('gives eight hours', async () => {
    const pick = chooseSharingUntil();
    useChooseStore.getState().answer(1);
    expect(await pick).toBe(new Date(NOW + 8 * 60 * 60 * 1000).toISOString());
  });

  it('gives no end time for until you turn it off', async () => {
    const pick = chooseSharingUntil();
    useChooseStore.getState().answer(2);
    expect(await pick).toBeNull();
  });

  it('changes nothing when cancelled', async () => {
    const pick = chooseSharingUntil();
    useChooseStore.getState().answer(null);
    expect(await pick).toBeUndefined();
  });
});

describe('choose', () => {
  it('cancels the open question when a new one comes', async () => {
    const first = choose({ title: 'A', options: [{ label: 'a', icon: 'time-outline' }] });
    const second = choose({ title: 'B', options: [{ label: 'b', icon: 'time-outline' }] });
    expect(await first).toBeNull();
    useChooseStore.getState().answer(0);
    expect(await second).toBe(0);
  });

  it('keeps the sheet content while it closes and answers once', async () => {
    const pick = choose({ title: 'A', options: [{ label: 'a', icon: 'time-outline' }] });
    useChooseStore.getState().hide();
    expect(useChooseStore.getState().request?.title).toBe('A');
    useChooseStore.getState().answer(0);
    useChooseStore.getState().answer(null);
    expect(await pick).toBe(0);
    expect(useChooseStore.getState().visible).toBe(false);
  });
});
