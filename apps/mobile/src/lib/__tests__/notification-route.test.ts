import { describe, expect, it } from '@jest/globals';

import { notificationTarget } from '@/lib/notification-route';

describe('notificationTarget', () => {
  it.each([
    [
      { type: 'message', conversationId: 'c1' },
      { base: '/chat', path: '/chat/c1' },
    ],
    [{ type: 'friend_request' }, { path: '/friends' }],
    [{ type: 'friend_accepted' }, { path: '/friends' }],
    [{ type: 'friend_accepted', actorId: 'u1' }, { path: '/person/u1' }],
    [{ type: 'post_comment', postId: 'p1' }, { path: '/post/p1' }],
    [{ type: 'post_reaction', postId: 'p1' }, { path: '/post/p1' }],
    [{ type: 'meetup_interest', meetupId: 'm1' }, { path: '/meetups/m1' }],
    [{ type: 'meetup_invite', meetupId: 'm1' }, { path: '/meetups/m1' }],
  ])('%j leads to %j', (data, target) => {
    expect(notificationTarget(data)).toEqual(target);
  });

  it.each([
    undefined,
    {},
    { type: 'unknown' },
    { type: 'message' },
    { type: 'post_comment', postId: 5 },
    { type: 'meetup_invite', meetupId: '' },
  ])('leads nowhere for %j', (data) => {
    expect(notificationTarget(data)).toBeNull();
  });
});
