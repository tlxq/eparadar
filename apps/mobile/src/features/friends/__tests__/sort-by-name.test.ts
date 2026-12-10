import { describe, expect, it } from '@jest/globals';

import { sortByName, type Friendship } from '@/features/friends/api';

const me = 'me';

function friendship(id: string, name: string, iAsked: boolean): Friendship {
  const other = { id: `p-${id}`, username: null, display_name: name, avatar_url: null };
  const mine = { id: me, username: null, display_name: 'Jag', avatar_url: null };
  return {
    id,
    requester_id: iAsked ? me : other.id,
    addressee_id: iAsked ? other.id : me,
    requester: iAsked ? mine : other,
    addressee: iAsked ? other : mine,
  } as unknown as Friendship;
}

describe('sortByName', () => {
  it('sorts by the friend’s name in Swedish order, whoever asked', () => {
    const list = [
      friendship('1', 'Östen', false),
      friendship('2', 'alva', true),
      friendship('3', 'Åsa', false),
      friendship('4', 'Bo', true),
    ];
    expect(sortByName(list, me).map((f) => f.id)).toEqual(['2', '4', '3', '1']);
  });
});
