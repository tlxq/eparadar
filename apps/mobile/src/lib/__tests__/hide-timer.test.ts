import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { choose } from '@/lib/choose';
import {
  chooseHideUntil,
  hiddenUntil,
  hiddenUntilText,
  isVisibleNow,
  visibilityOf,
} from '@/lib/hide-timer';
import { useChooseStore } from '@/store/choose';

const NOW = new Date('2026-12-09T12:00:00Z').getTime();

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  useChooseStore.setState({ request: null, visible: false });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('visibilityOf', () => {
  it('is unknown while the location has not loaded', () => {
    expect(visibilityOf(undefined, NOW)).toBe('unknown');
  });

  it('is hidden when the server has no row', () => {
    expect(visibilityOf(null, NOW)).toBe('hidden');
  });

  it('is visible while sharing and not hidden', () => {
    expect(visibilityOf({ sharing_enabled: true, hidden_until: null }, NOW)).toBe('visible');
  });

  it('is hidden when sharing is off', () => {
    expect(visibilityOf({ sharing_enabled: false, hidden_until: null }, NOW)).toBe('hidden');
  });

  it('is hidden during a timed hide and visible once it has run out', () => {
    const until = new Date(NOW + 1000).toISOString();
    expect(visibilityOf({ sharing_enabled: true, hidden_until: until }, NOW)).toBe('hidden');
    expect(visibilityOf({ sharing_enabled: true, hidden_until: until }, NOW + 1000)).toBe(
      'visible',
    );
  });
});

describe('isVisibleNow', () => {
  it('is off when sharing is off', () => {
    expect(isVisibleNow({ sharing_enabled: false, hidden_until: null }, NOW)).toBe(false);
  });

  it('is on while sharing and not hidden', () => {
    expect(isVisibleNow({ sharing_enabled: true, hidden_until: null }, NOW)).toBe(true);
  });

  it('is off until the hide ends', () => {
    const until = new Date(NOW + 1000).toISOString();
    expect(isVisibleNow({ sharing_enabled: true, hidden_until: until }, NOW)).toBe(false);
    expect(isVisibleNow({ sharing_enabled: true, hidden_until: until }, NOW + 1000)).toBe(true);
  });
});

describe('hiddenUntil', () => {
  it('drops a hide that has passed', () => {
    const until = new Date(NOW - 1000).toISOString();
    expect(hiddenUntil({ sharing_enabled: true, hidden_until: until }, NOW)).toBeNull();
  });
});

describe('hiddenUntilText', () => {
  it('has no text without an end time', () => {
    expect(hiddenUntilText(null)).toBeNull();
  });
});

describe('chooseHideUntil', () => {
  it('offers 3 hours, 24 hours and until you show yourself', async () => {
    const pick = chooseHideUntil();
    const request = useChooseStore.getState().request;
    expect(request?.title).toBe('Hur länge vill du vara gömd?');
    expect(request?.options.map((option) => option.label)).toEqual([
      '3 timmar',
      '24 timmar',
      'Tills jag visar mig',
    ]);
    useChooseStore.getState().answer(0);
    expect(await pick).toBe(new Date(NOW + 3 * 60 * 60 * 1000).toISOString());
  });

  it('gives 24 hours', async () => {
    const pick = chooseHideUntil();
    useChooseStore.getState().answer(1);
    expect(await pick).toBe(new Date(NOW + 24 * 60 * 60 * 1000).toISOString());
  });

  it('gives no end time for until you show yourself', async () => {
    const pick = chooseHideUntil();
    useChooseStore.getState().answer(2);
    expect(await pick).toBeNull();
  });

  it('changes nothing when cancelled', async () => {
    const pick = chooseHideUntil();
    useChooseStore.getState().answer(null);
    expect(await pick).toBeUndefined();
  });
});

describe('choose', () => {
  it('cancels the open question when a new one comes', async () => {
    const first = choose({ title: 'A', options: [{ label: 'a', icon: 'clock' }] });
    const second = choose({ title: 'B', options: [{ label: 'b', icon: 'clock' }] });
    expect(await first).toBeNull();
    useChooseStore.getState().answer(0);
    expect(await second).toBe(0);
  });

  it('keeps the sheet content while it closes and answers once', async () => {
    const pick = choose({ title: 'A', options: [{ label: 'a', icon: 'clock' }] });
    useChooseStore.getState().hide();
    expect(useChooseStore.getState().request?.title).toBe('A');
    useChooseStore.getState().answer(0);
    useChooseStore.getState().answer(null);
    expect(await pick).toBe(0);
    expect(useChooseStore.getState().visible).toBe(false);
  });
});
