import { isTonight } from '@/features/feed/evening';
import type { Meetup, MyMeetupInvite } from '@/features/meetups/api';

type HangGroups = {
  invited: Meetup[];
  tonight: Meetup[];
  later: Meetup[];
};

export function groupHang(
  meetups: Meetup[] | undefined,
  invites: MyMeetupInvite[] | undefined,
  now: Date = new Date(),
): HangGroups {
  const pending = new Set(
    (invites ?? []).filter((i) => i.status === 'invited').map((i) => i.meetup_id),
  );
  const groups: HangGroups = { invited: [], tonight: [], later: [] };
  for (const m of meetups ?? []) {
    if (pending.has(m.id)) groups.invited.push(m);
    else if (isTonight(m.starts_at, now)) groups.tonight.push(m);
    else groups.later.push(m);
  }
  return groups;
}
