import { describe, expect, it } from '@jest/globals';

import { suggestEmail } from '@/features/auth/email-typo';

describe('suggestEmail', () => {
  it.each([
    ['kim@gmial.com', 'kim@gmail.com'],
    ['kim@gnail.com', 'kim@gmail.com'],
    ['kim@gmail.con', 'kim@gmail.com'],
    ['kim@gmaill.com', 'kim@gmail.com'],
    ['kim@gmail.se', 'kim@gmail.com'],
    ['kim@hotmial.com', 'kim@hotmail.com'],
    ['kim@hotmail.co', 'kim@hotmail.com'],
    ['kim@outlok.com', 'kim@outlook.com'],
    ['kim@icloud.co', 'kim@icloud.com'],
    ['kim@iclod.com', 'kim@icloud.com'],
    ['Kim.Test@GMIAL.COM', 'Kim.Test@gmail.com'],
    ['  kim@gmial.com ', 'kim@gmail.com'],
  ])('suggests for %s', (input, expected) => {
    expect(suggestEmail(input)).toBe(expected);
  });

  it.each([
    'kim@gmail.com',
    'kim@hotmail.se',
    'kim@live.se',
    'kim@mail.com',
    'kim@me.com',
    'kim@skola.se',
    'kim@example.com',
    'kim@elev.stockholm.se',
    'kim@proton.me',
  ])('leaves %s alone', (input) => {
    expect(suggestEmail(input)).toBeNull();
  });

  it('ignores input that is not an address yet', () => {
    expect(suggestEmail('')).toBeNull();
    expect(suggestEmail('kim')).toBeNull();
    expect(suggestEmail('kim@')).toBeNull();
    expect(suggestEmail('kim@gmail')).toBeNull();
    expect(suggestEmail('@gmial.com')).toBeNull();
    expect(suggestEmail('a@b@gmial.com')).toBeNull();
  });
});
