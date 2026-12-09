import { describe, expect, it } from '@jest/globals';

import appJson from '../../../app.json';
import assetLinks from '../../../../web/public/.well-known/assetlinks.json';
import vercel from '../../../../web/vercel.json';
import { FRIEND_LINK_HOST, FRIEND_LINK_PATH, friendCodeLink } from '@/features/friends/friend-code';

const SHA256 = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;

describe('https app links', () => {
  it('lets Android open the friend link in the app', () => {
    const filter = appJson.expo.android.intentFilters.find((f) =>
      f.data.some((d) => d.host === FRIEND_LINK_HOST),
    );

    expect(filter?.autoVerify).toBe(true);
    expect(filter?.data).toContainEqual({
      scheme: 'https',
      host: FRIEND_LINK_HOST,
      pathPrefix: FRIEND_LINK_PATH,
    });
    expect(friendCodeLink('K7P2QX')).toBe(`https://${FRIEND_LINK_HOST}${FRIEND_LINK_PATH}K7P2QX`);
  });

  it('names the store app and its signing keys on the website', () => {
    const target = assetLinks.find((entry) =>
      entry.relation.includes('delegate_permission/common.handle_all_urls'),
    )?.target;

    expect(target?.namespace).toBe('android_app');
    expect(target?.package_name).toBe(appJson.expo.android.package);
    expect(target?.sha256_cert_fingerprints.length).toBeGreaterThan(0);
    for (const fingerprint of target?.sha256_cert_fingerprints ?? []) {
      expect(fingerprint).toMatch(SHA256);
    }
  });

  it('sends friend links without the app to the friend code page', () => {
    expect(vercel.rewrites).toContainEqual({
      source: `${FRIEND_LINK_PATH}:code`,
      destination: '/kompiskod',
    });
  });
});
