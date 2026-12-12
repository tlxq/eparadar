import { afterEach, describe, expect, it } from '@jest/globals';
import { Platform } from 'react-native';

import { directionsUrl } from '../directions';

describe('directionsUrl', () => {
  const original = Platform.OS;
  afterEach(() => {
    Platform.OS = original;
  });

  it('opens Apple Maps on iOS', () => {
    Platform.OS = 'ios';
    expect(directionsUrl(59.33, 18.06, 'Macken')).toBe('https://maps.apple.com/?daddr=59.33,18.06');
  });

  it('uses a geo link with the name on Android', () => {
    Platform.OS = 'android';
    expect(directionsUrl(59.33, 18.06, 'Kväll vid macken')).toBe(
      'geo:0,0?q=59.33,18.06(Kv%C3%A4ll%20vid%20macken)',
    );
  });

  it('opens Google Maps on the web', () => {
    Platform.OS = 'web';
    expect(directionsUrl(59.33, 18.06, 'Macken')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=59.33,18.06',
    );
  });
});
