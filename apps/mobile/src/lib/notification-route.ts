export type NotificationTarget = { base?: string; path: string };

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}

export function notificationTarget(
  data: Record<string, unknown> | undefined,
): NotificationTarget | null {
  if (!data) return null;
  const conversationId = text(data.conversationId);
  const meetupId = text(data.meetupId);
  const postId = text(data.postId);
  const actorId = text(data.actorId);
  switch (data.type) {
    case 'message':
      return conversationId ? { base: '/chat', path: `/chat/${conversationId}` } : null;
    case 'friend_request':
      return { path: '/friends' };
    case 'friend_accepted':
      return { path: actorId ? `/person/${actorId}` : '/friends' };
    case 'meetup_interest':
    case 'meetup_invite':
      return meetupId ? { path: `/meetups/${meetupId}` } : null;
    case 'post_comment':
    case 'post_reaction':
      return postId ? { path: `/post/${postId}` } : null;
    default:
      return null;
  }
}
