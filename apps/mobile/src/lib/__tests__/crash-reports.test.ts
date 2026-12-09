import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockApps: unknown[] = [];
const mockRecordError = jest.fn();

jest.mock('@react-native-firebase/app', () => ({
  getApps: () => mockApps,
}));

jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: () => 'crashlytics',
  recordError: (crashlytics: unknown, error: Error) => mockRecordError(crashlytics, error),
}));

import { reportError } from '@/lib/crash-reports';

describe('reportError', () => {
  beforeEach(() => {
    mockApps.length = 0;
    mockRecordError.mockClear();
  });

  it('sends nothing from a build without Firebase', () => {
    reportError(new Error('boom'));

    expect(mockRecordError).not.toHaveBeenCalled();
  });

  it('sends the error to Crashlytics', () => {
    mockApps.push({ name: '[DEFAULT]' });
    const error = new Error('boom');

    reportError(error);

    expect(mockRecordError).toHaveBeenCalledWith('crashlytics', error);
  });
});
