import type { InfiniteData } from '@tanstack/react-query';

import type { Conversation, ConversationMember } from '@/lib/chat-state';
import type { ProfileSummary } from '@/lib/profile';
import { DAY_MS } from '@/lib/time';

export const SAVED_MAX_AGE_MS = DAY_MS;

type Json = Record<string, unknown>;
type SavedQuery = {
  queryKey: readonly unknown[];
  queryHash: string;
  state: Json;
};

export type SavedClient = {
  timestamp: number;
  buster: string;
  clientState: { mutations: unknown[]; queries: SavedQuery[] };
};

function record(value: unknown): Json | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : null;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function card(value: unknown): ProfileSummary | null {
  const row = record(value);
  if (!row) return null;
  return {
    id: str(row.id) ?? '',
    username: str(row.username) as string,
    display_name: str(row.display_name) ?? '',
    avatar_url: str(row.avatar_url),
  };
}

function post(value: unknown): Json | null {
  const row = record(value);
  if (!row || !str(row.id)) return null;
  const car = record(row.car);
  return {
    id: row.id as string,
    author_id: str(row.author_id) ?? '',
    body: str(row.body),
    car_id: str(row.car_id),
    created_at: str(row.created_at) ?? '',
    edited_at: str(row.edited_at),
    image_url: str(row.image_url),
    image_signed_url: null,
    author: card(row.author),
    car: car
      ? {
          id: str(car.id) ?? '',
          make: str(car.make),
          model: str(car.model),
          nickname: str(car.nickname),
          photo_url: str(car.photo_url),
        }
      : null,
    reactions: list(row.reactions).flatMap((item): Json[] => {
      const reaction = record(item);
      if (!reaction) return [];
      return [
        {
          user_id: str(reaction.user_id) ?? '',
          emoji: str(reaction.emoji) ?? '',
          profile: card(reaction.profile),
        },
      ];
    }),
    place: null,
    comments: list(row.comments).flatMap((item) => {
      const count = record(item)?.count;
      return typeof count === 'number' ? [{ count }] : [];
    }),
  };
}

function feed(value: unknown): InfiniteData<Json[]> | null {
  const data = record(value);
  if (!data) return null;
  const first = list(data.pages)[0];
  const posts = list(first).flatMap((item) => post(item) ?? []) as Json[];
  return { pages: [posts], pageParams: [0] };
}

function member(value: unknown): ConversationMember[] {
  const row = record(value);
  if (!row) return [];
  return [
    {
      user_id: str(row.user_id) ?? '',
      last_read_at: str(row.last_read_at),
      role: row.role === 'admin' ? 'admin' : 'member',
      joined_at: str(row.joined_at) ?? undefined,
      added_at: str(row.added_at),
      profiles: card(row.profiles),
    },
  ];
}

function conversation(value: unknown): Conversation[] {
  const row = record(value);
  if (!row || !str(row.id)) return [];
  const last = record(list(row.messages)[0]);
  return [
    {
      id: row.id as string,
      name: str(row.name),
      avatar_path: str(row.avatar_path),
      is_group: row.is_group === true,
      created_at: str(row.created_at) ?? '',
      muted_until: str(row.muted_until),
      conversation_members: list(row.conversation_members).flatMap(member),
      messages: last
        ? [
            {
              body: null,
              created_at: str(last.created_at) ?? '',
              sender_id: str(last.sender_id) ?? '',
              image_path: null,
              post_id: null,
            },
          ]
        : [],
    },
  ];
}

function conversations(value: unknown): Conversation[] | null {
  return Array.isArray(value) ? value.flatMap(conversation) : null;
}

function friendship(value: unknown): Json[] {
  const row = record(value);
  if (!row || !str(row.id)) return [];
  return [
    {
      id: row.id,
      requester_id: row.requester_id,
      addressee_id: row.addressee_id,
      status: row.status,
      blocked_by: str(row.blocked_by),
      created_at: row.created_at,
      responded_at: str(row.responded_at),
      user_a: str(row.user_a),
      user_b: str(row.user_b),
      requester: card(row.requester),
      addressee: card(row.addressee),
    },
  ];
}

function friendships(value: unknown): Json[] | null {
  return Array.isArray(value) ? value.flatMap(friendship) : null;
}

function suggested(value: unknown): Json[] | null {
  if (!Array.isArray(value)) return null;
  return value.flatMap((item) => {
    const person = card(item);
    const count = record(item)?.mutual_count;
    return person ? [{ ...person, mutual_count: typeof count === 'number' ? count : 0 }] : [];
  });
}

function ownProfile(value: unknown): Json | null {
  const row = record(value);
  if (!row) return null;
  return {
    id: str(row.id),
    username: str(row.username),
    display_name: str(row.display_name),
    avatar_url: str(row.avatar_url),
    created_at: str(row.created_at),
    onboarded_at: str(row.onboarded_at),
    bio: str(row.bio),
  };
}

type Saver = { whole: boolean; clean: (data: unknown) => unknown };

const savers: Record<string, Saver | undefined> = {
  posts: { whole: false, clean: feed },
  conversations: { whole: true, clean: conversations },
  friends: { whole: true, clean: friendships },
  friendRequests: { whole: true, clean: friendships },
  outgoingRequests: { whole: true, clean: friendships },
  suggestedPolare: { whole: true, clean: suggested },
  profile: { whole: true, clean: ownProfile },
};

function saverFor(queryKey: readonly unknown[], userId: string): Saver | null {
  const root = queryKey[0];
  if (typeof root !== 'string' || !Object.hasOwn(savers, root)) return null;
  const saver = savers[root]!;
  if (saver.whole) return queryKey.length === 2 && queryKey[1] === userId ? saver : null;
  return queryKey.length === 1 ? saver : null;
}

function savedState(data: unknown, dataUpdatedAt: number): Json {
  return {
    data,
    dataUpdatedAt,
    dataUpdateCount: 1,
    error: null,
    errorUpdateCount: 0,
    errorUpdatedAt: 0,
    fetchFailureCount: 0,
    fetchFailureReason: null,
    fetchMeta: null,
    isInvalidated: false,
    status: 'success',
    fetchStatus: 'idle',
  };
}

function cleanSavedQueries(queries: unknown, userId: string): SavedQuery[] {
  const now = Date.now();
  return list(queries).flatMap((item) => {
    const query = record(item) as SavedQuery | null;
    if (!query || !Array.isArray(query.queryKey)) return [];
    const saver = saverFor(query.queryKey, userId);
    const updatedAt = query.state?.dataUpdatedAt;
    if (!saver || query.state?.status !== 'success') return [];
    if (typeof updatedAt !== 'number' || now - updatedAt > SAVED_MAX_AGE_MS) return [];
    const data = saver.clean(query.state.data);
    if (data === null) return [];
    return [
      { queryKey: query.queryKey, queryHash: query.queryHash, state: savedState(data, updatedAt) },
    ];
  });
}

export function serializeSaved(client: SavedClient, userId: string): string {
  return JSON.stringify({
    timestamp: client.timestamp,
    buster: client.buster,
    clientState: {
      mutations: [],
      queries: cleanSavedQueries(client.clientState.queries, userId),
    },
  });
}

export function parseSaved(text: string, userId: string): SavedClient {
  const value = record(JSON.parse(text));
  const state = record(value?.clientState);
  if (!value || !state || typeof value.timestamp !== 'number' || !Array.isArray(state.queries)) {
    throw new Error('saved queries unreadable');
  }
  return {
    timestamp: value.timestamp,
    buster: typeof value.buster === 'string' ? value.buster : '',
    clientState: { mutations: [], queries: cleanSavedQueries(state.queries, userId) },
  };
}
