import { describe, expect, it } from '@jest/globals';

import { groupReactors } from '@/features/feed/reactors';
import type { PostReaction } from '@/features/feed/api';

function reaction(userId: string, emoji: string, name: string | null = 'Alva Ek'): PostReaction {
  return {
    user_id: userId,
    emoji,
    profile: name ? { display_name: name, avatar_url: 'a.jpg' } : null,
  } as PostReaction;
}

describe('groupReactors', () => {
  it('gives one row per person when someone used two emoji', () => {
    const rows = groupReactors(
      [reaction('u1', '🔥'), reaction('u2', '👍', 'Bo'), reaction('u1', '😂')],
      'me',
    );

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ userId: 'u1', name: 'Alva Ek', emoji: '🔥 😂' });
    expect(rows[1]).toMatchObject({ userId: 'u2', name: 'Bo', emoji: '👍' });
  });

  it('says Du for yourself and the unknown-user word without a profile', () => {
    const rows = groupReactors([reaction('me', '🔥'), reaction('u3', '👍', null)], 'me');

    expect(rows[0].name).toBe('Du');
    expect(rows[1].name).toBe('Okänd användare');
    expect(rows[1].avatarPath).toBeNull();
  });

  it('is empty when nobody reacted', () => {
    expect(groupReactors([], 'me')).toEqual([]);
  });
});
