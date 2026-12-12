import { describe, expect, it } from '@jest/globals';

import appJson from '../../../app.json';

const UNUSED = [
  'android.permission.RECORD_AUDIO',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.ACTIVITY_RECOGNITION',
];

describe('android permissions', () => {
  it('blocks the permissions libraries add but the app never uses', () => {
    expect(appJson.expo.android.blockedPermissions).toEqual(expect.arrayContaining(UNUSED));
  });

  it('never asks for a blocked permission', () => {
    const asked = new Set(appJson.expo.android.permissions);
    expect(UNUSED.filter((p) => asked.has(p))).toEqual([]);
  });
});
