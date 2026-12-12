import { describe, expect, it } from '@jest/globals';

import type { Meetup } from '@/features/meetups/api';
import { groupHang } from '@/features/meetups/hang-groups';

const now = new Date(2026, 9, 12, 12, 0);

function meetup(id: string, startsAt: Date): Meetup {
  return {
    id,
    creator_id: 'u1',
    title: id,
    vibe: 'hang',
    lat: 59.3,
    lng: 18,
    starts_at: startsAt.toISOString(),
    description: null,
    interest_count: 0,
    here_now_count: 0,
  };
}

describe('groupHang', () => {
  it('puts pending invites first, then tonight, then later', () => {
    const groups = groupHang(
      [
        meetup('invited', new Date(2026, 9, 14, 18, 0)),
        meetup('tonight', new Date(2026, 9, 12, 20, 0)),
        meetup('later', new Date(2026, 9, 15, 18, 0)),
      ],
      [{ meetup_id: 'invited', status: 'invited' }],
      now,
    );
    expect(groups.invited.map((m) => m.id)).toEqual(['invited']);
    expect(groups.tonight.map((m) => m.id)).toEqual(['tonight']);
    expect(groups.later.map((m) => m.id)).toEqual(['later']);
  });

  it('keeps an answered invite in its time group', () => {
    const groups = groupHang(
      [meetup('a', new Date(2026, 9, 12, 20, 0))],
      [{ meetup_id: 'a', status: 'going' }],
      now,
    );
    expect(groups.invited).toEqual([]);
    expect(groups.tonight).toHaveLength(1);
  });

  it('handles no data', () => {
    expect(groupHang(undefined, undefined, now)).toEqual({ invited: [], tonight: [], later: [] });
  });
});
