import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import versionFile from '../../../../web/public/app/version.json';

let mockApplicationId: string | null = 'com.tlxq.eparadar';
let mockBuild: string | null = '12';

jest.mock('expo-application', () => ({
  get applicationId() {
    return mockApplicationId;
  },
  get nativeBuildVersion() {
    return mockBuild;
  },
}));
jest.mock('react-native', () => ({ Platform: { OS: 'android' }, AppState: {} }));

import { VERSION_URL, fetchStoreLinkIfTooOld, storeLinkIfTooOld } from '@/lib/app-version';

const store = 'https://play.google.com/store/apps/details?id=com.tlxq.eparadar';
const file = { android: { minBuild: 10, store } };

describe('storeLinkIfTooOld', () => {
  it('sends a build below the lowest one to the store', () => {
    expect(storeLinkIfTooOld(file, 'android', '9')).toBe(store);
  });

  it('lets the lowest build and newer ones in', () => {
    expect(storeLinkIfTooOld(file, 'android', '10')).toBeNull();
    expect(storeLinkIfTooOld(file, 'android', '11')).toBeNull();
  });

  it('lets the app open when the file says nothing usable', () => {
    expect(storeLinkIfTooOld(file, 'ios', '1')).toBeNull();
    expect(storeLinkIfTooOld(null, 'android', '1')).toBeNull();
    expect(storeLinkIfTooOld({ android: { minBuild: '10', store } }, 'android', '1')).toBeNull();
    expect(storeLinkIfTooOld({ android: { minBuild: 10 } }, 'android', '1')).toBeNull();
    expect(
      storeLinkIfTooOld({ android: { minBuild: 10, store: 'market://x' } }, 'android', '1'),
    ).toBeNull();
    expect(storeLinkIfTooOld(file, 'android', null)).toBeNull();
    expect(storeLinkIfTooOld(file, 'android', '1.0')).toBeNull();
  });

  it('lets 0.6.0 (build 15) through and sends older builds to the store', () => {
    expect(storeLinkIfTooOld(versionFile, 'android', '15')).toBeNull();
    expect(storeLinkIfTooOld(versionFile, 'android', '14')).toBe(store);
    expect(versionFile.android.store).toBe(store);
  });
});

describe('fetchStoreLinkIfTooOld', () => {
  const fetchMock = jest.fn<typeof fetch>();

  beforeEach(() => {
    mockApplicationId = 'com.tlxq.eparadar';
    mockBuild = '9';
    fetchMock.mockReset();
    global.fetch = fetchMock as typeof fetch;
  });

  it('reads the file on the website', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(file)));
    await expect(fetchStoreLinkIfTooOld()).resolves.toBe(store);
    expect(fetchMock.mock.calls[0][0]).toBe(VERSION_URL);
  });

  it('skips the check in dev builds', async () => {
    mockApplicationId = 'com.tlxq.eparadar.dev';
    await expect(fetchStoreLinkIfTooOld()).resolves.toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('opens the app when the website is down or offline', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 500 }));
    await expect(fetchStoreLinkIfTooOld()).resolves.toBeNull();
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(fetchStoreLinkIfTooOld()).resolves.toBeNull();
    fetchMock.mockResolvedValue(new Response('<html>'));
    await expect(fetchStoreLinkIfTooOld()).resolves.toBeNull();
  });
});
