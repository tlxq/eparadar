import { describe, expect, it } from '@jest/globals';
import { AvatarPalette } from '@eparadar/theme/colors';

import { avatarFill, avatarInitial } from '@/lib/avatar-look';

describe('avatar look', () => {
  it('gives one upper-case letter', () => {
    expect(avatarInitial('  anna lind')).toBe('A');
    expect(avatarInitial('Åsa')).toBe('Å');
    expect(avatarInitial('')).toBe('?');
  });

  it('gives the same palette colour for the same name', () => {
    expect(avatarFill('Anna')).toBe(avatarFill(' Anna '));
    expect(AvatarPalette).toContain(avatarFill('Anna'));
    expect(avatarFill('')).toBe(avatarFill('?'));
  });
});
