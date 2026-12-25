import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const mockReportError = jest.fn();

jest.mock('@/lib/crash-reports', () => ({
  reportError: (error: Error) => mockReportError(error),
}));

let mockVersion = '1.0.0';

jest.mock('expo-application', () => ({
  get nativeApplicationVersion() {
    return mockVersion;
  },
  nativeBuildVersion: '7',
}));

import { forgetPerson } from '@/features/friends/forget-person';
import { queryKeys } from '@/lib/query-keys';
import {
  RESTORE_WAIT_MS,
  SAVED_KEY,
  startQueryPersistence,
  stopQueryPersistence,
  wipeSavedQueries,
} from '@/lib/query-persist';
import { SAVED_MAX_AGE_MS } from '@/lib/saved-queries';
import { HOUR_MS } from '@/lib/time';
import { applySession } from '@/lib/session-change';
import { queryClient } from '@/lib/queryClient';
import { useAuthStore } from '@/store/auth';
import { createTestQueryClient } from '@/test-utils/query-client';

const ME = 'user-me';
const OTHER = 'user-other';
const KEY = SAVED_KEY;

const card = (id: string, name: string) => ({
  id,
  username: `${name}1`,
  display_name: name,
  avatar_url: `${id}/a.jpg`,
});

function feedPage() {
  return {
    pages: [
      [
        {
          id: 'p1',
          author_id: OTHER,
          body: 'Ny lack på epan',
          car_id: null,
          created_at: '2026-12-24T10:00:00Z',
          edited_at: null,
          image_url: `${OTHER}/p1.jpg`,
          image_signed_url: 'https://x.supabase.co/sign/SECRETTOKEN',
          author: card(OTHER, 'Olle'),
          car: null,
          reactions: [{ user_id: ME, emoji: '🔥', profile: card(ME, 'Mia') }],
          place: { lat: 59.3293, lng: 18.0686, expires_at: '2026-12-25T05:00:00Z' },
          comments: [{ count: 2 }],
        },
      ],
    ],
    pageParams: [0],
  };
}

function conversation(withOther = OTHER) {
  return {
    id: 'c1',
    name: null,
    avatar_path: null,
    is_group: false,
    created_at: '2026-12-01T10:00:00Z',
    muted_until: null,
    conversation_members: [
      {
        user_id: ME,
        last_read_at: null,
        role: 'member',
        added_at: null,
        profiles: card(ME, 'Mia'),
      },
      {
        user_id: withOther,
        last_read_at: null,
        role: 'member',
        added_at: null,
        profiles: card(withOther, 'Olle'),
      },
    ],
    messages: [
      {
        body: 'hemligt meddelande',
        created_at: '2026-12-24T11:00:00Z',
        sender_id: withOther,
        image_path: 'c1/secret.jpg',
        post_id: 'p-secret',
      },
    ],
  };
}

const friendship = {
  id: 'f1',
  requester_id: ME,
  addressee_id: OTHER,
  status: 'accepted',
  blocked_by: null,
  created_at: '2026-12-02T10:00:00Z',
  responded_at: null,
  user_a: null,
  user_b: null,
  requester: card(ME, 'Mia'),
  addressee: card(OTHER, 'Olle'),
};

function fill(client: ReturnType<typeof createTestQueryClient>) {
  client.setQueryData(queryKeys.posts(), feedPage());
  client.setQueryData(queryKeys.conversations(ME), [conversation()]);
  client.setQueryData(queryKeys.friends(ME), [friendship]);
  client.setQueryData(queryKeys.friendRequests(ME), []);
  client.setQueryData(queryKeys.outgoingRequests(ME), []);
  client.setQueryData(queryKeys.suggestedPolare(ME), [{ ...card('s1', 'Sara'), mutual_count: 2 }]);
  client.setQueryData(queryKeys.profile(ME), {
    ...card(ME, 'Mia'),
    created_at: '2026-11-01T10:00:00Z',
    onboarded_at: '2026-11-01T10:05:00Z',
    bio: 'Gillar Volvo',
  });
  client.setQueryData(queryKeys.myLocation(ME), { lat: 59.1111, lng: 18.2222 });
  client.setQueryData(queryKeys.friendLocations(ME), [
    { user_id: OTHER, lat: 59.3333, lng: 18.4444, status: 'Hänger på macken' },
  ]);
  client.setQueryData(queryKeys.spots(), [
    { id: 's1', name: 'Hemliga stället', lat: 59.5, lng: 18.5 },
  ]);
  client.setQueryData(queryKeys.messages('c1'), [{ id: 'm1', body: 'hemligt meddelande' }]);
  client.setQueryData(queryKeys.meetups(), [{ id: 'm1', name: 'Häng vid macken', lat: 59.6 }]);
  client.setQueryData(queryKeys.mapPosts(), [{ id: 'p1', lat: 59.7 }]);
  client.setQueryData(queryKeys.profile(OTHER), { ...card(OTHER, 'Olle'), bio: 'annans bio' });
  client.setQueryData(['somethingNew', ME], { lat: 59.8 });
}

async function tick(ms = 3000) {
  await jest.advanceTimersByTimeAsync(ms);
}

async function saved(key = KEY) {
  const text = await AsyncStorage.getItem(key);
  return text
    ? (JSON.parse(text) as {
        timestamp: number;
        buster: string;
        clientState: { queries: { queryKey: unknown[]; state: { data: unknown } }[] };
      })
    : null;
}

async function start(client: ReturnType<typeof createTestQueryClient>, userId = ME) {
  const ready = startQueryPersistence(client, userId);
  await tick(10);
  await ready;
}

describe('saved queries', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.restoreAllMocks();
    mockReportError.mockClear();
    mockVersion = '1.0.0';
    stopQueryPersistence();
    await wipeSavedQueries();
    await tick(10);
  });

  afterEach(() => {
    stopQueryPersistence();
    jest.useRealTimers();
  });

  it('saves only the allow-listed queries', async () => {
    const client = createTestQueryClient();
    await start(client);
    fill(client);
    await tick();
    const blob = await saved();
    const keys = blob!.clientState.queries.map((query) => query.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([
        queryKeys.posts(),
        queryKeys.conversations(ME),
        queryKeys.friends(ME),
        queryKeys.friendRequests(ME),
        queryKeys.outgoingRequests(ME),
        queryKeys.suggestedPolare(ME),
        queryKeys.profile(ME),
      ]),
    );
    expect(keys).toHaveLength(7);
  });

  it('puts no position, status, spot, place, message text or photo link in the blob', async () => {
    const client = createTestQueryClient();
    await start(client);
    fill(client);
    await tick();
    const text = (await AsyncStorage.getItem(KEY))!;
    for (const forbidden of [
      '59.3293',
      '18.0686',
      '59.1111',
      '59.3333',
      'Hänger på macken',
      'Hemliga stället',
      'Häng vid macken',
      'hemligt meddelande',
      'SECRETTOKEN',
      'secret.jpg',
      'p-secret',
      'annans bio',
      '"lat"',
      '"lng"',
      '"place":{',
      '"expires_at"',
    ]) {
      expect(text).not.toContain(forbidden);
    }
    expect(text).toContain('Ny lack på epan');
    expect(text).toContain('Olle');
  });

  it('keeps the feed to the first page and leaves the chat preview text out', async () => {
    const client = createTestQueryClient();
    await start(client);
    fill(client);
    await tick();
    const blob = await saved();
    const chat = blob!.clientState.queries.find((q) => q.queryKey[0] === 'conversations');
    const row = (chat!.state.data as { messages: { body: unknown; created_at: string }[] }[])[0];
    expect(row.messages[0].body).toBeNull();
    expect(row.messages[0].created_at).toBe('2026-12-24T11:00:00Z');
  });

  it('does not save a new query key until it is put on the list', async () => {
    const client = createTestQueryClient();
    await start(client);
    client.setQueryData(['somethingNew', ME], { a: 1 });
    client.setQueryData(['somethingNew'], { a: 1 });
    await tick();
    const blob = await saved();
    expect(blob?.clientState.queries ?? []).toEqual([]);
  });

  it('saves none of the keys in query-keys.ts except the listed roots', async () => {
    const samples = [
      queryKeys.meetupDetail('x'),
      queryKeys.post('x'),
      queryKeys.postComments('x'),
      queryKeys.mapPosts(),
      queryKeys.authorPosts(ME),
      queryKeys.myPostCount(ME),
      queryKeys.cars(ME),
      queryKeys.car('x'),
      queryKeys.carPosts('x'),
      queryKeys.mutualFriends(ME),
      queryKeys.birthYear(ME),
      queryKeys.conversation('c1'),
      queryKeys.messages('c1'),
      queryKeys.failedMessages('c1'),
      queryKeys.notificationSettings(ME),
      queryKeys.myLocation(ME),
      queryKeys.friendLocations(ME),
      queryKeys.spots(),
      queryKeys.spotPhotos('s'),
      queryKeys.signedUrl('avatars', 'p'),
      queryKeys.spotPhotoCounts(),
      queryKeys.warningVotes('s'),
      queryKeys.sharedMeetup('m'),
      queryKeys.eveningHeat(ME),
      queryKeys.isAdmin(ME),
      queryKeys.adminReports(),
      queryKeys.newMembers(),
      queryKeys.blocked(ME),
      queryKeys.suggestMe(ME),
      queryKeys.meetups(),
      queryKeys.notifications(ME),
      queryKeys.notificationsDot(ME),
      queryKeys.notificationsSeen(ME),
    ];
    const client = createTestQueryClient();
    await start(client);
    for (const key of samples) client.setQueryData(key, { x: 1 });
    await tick();
    expect((await saved())?.clientState.queries ?? []).toEqual([]);
  });

  it('leaves the notification list and its dot out of the saved copy', async () => {
    const client = createTestQueryClient();
    await start(client);
    client.setQueryData(queryKeys.notifications(ME), {
      pages: [[{ id: 'n1', kind: 'post_comment', actor: { display_name: 'Kim' } }]],
      pageParams: [null],
    });
    client.setQueryData(queryKeys.notificationsDot(ME), true);
    client.setQueryData(queryKeys.notificationsSeen(ME), '2026-12-25T10:00:00Z');
    await tick();
    const blob = JSON.stringify(await saved());
    expect(blob).not.toContain('notifications');
    expect(blob).not.toContain('Kim');
  });

  it('brings the saved content back at once in a new start', async () => {
    const first = createTestQueryClient();
    await start(first);
    fill(first);
    await tick();
    stopQueryPersistence();

    const second = createTestQueryClient();
    await start(second);
    const feed = second.getQueryState(queryKeys.posts());
    expect(feed?.status).toBe('success');
    expect(
      second.getQueryData<{ pages: { place: unknown; image_signed_url: unknown }[][] }>(
        queryKeys.posts(),
      )!.pages[0][0].place,
    ).toBeNull();
    expect(second.getQueryData(queryKeys.profile(OTHER))).toBeUndefined();
    expect(second.getQueryData(queryKeys.friendLocations(ME))).toBeUndefined();
  });

  it('never saves a signed photo link', async () => {
    const client = createTestQueryClient();
    await start(client);
    fill(client);
    await tick();
    const text = (await AsyncStorage.getItem(KEY)) ?? '';
    expect(text).toContain('p1');
    expect(text).not.toContain('SECRETTOKEN');
    expect(text).not.toContain('image_signed_url');
  });

  it('empties the saved copy at sign-out', async () => {
    const session = { user: { id: ME } } as Session;
    useAuthStore.getState().setSession(null);
    await applySession(session);
    fill(queryClient);
    await tick();
    expect(await AsyncStorage.getItem(KEY)).not.toBeNull();
    await applySession(null);
    await tick();
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
    queryClient.clear();
  });

  it('does not let a write that was waiting land after the sign-out wipe', async () => {
    const client = createTestQueryClient();
    await start(client);
    client.setQueryData(queryKeys.friends(ME), [friendship]);
    await tick(1);
    client.setQueryData(queryKeys.friends(ME), [friendship, { ...friendship, id: 'f2' }]);
    await wipeSavedQueries();
    await tick(10000);
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
    client.setQueryData(queryKeys.friends(ME), []);
    await tick(10000);
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });

  it('empties the saved copy when the account is deleted', async () => {
    const client = createTestQueryClient();
    await start(client);
    fill(client);
    await tick();
    expect(await AsyncStorage.getItem(KEY)).not.toBeNull();
    await wipeSavedQueries();
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });

  it('does not give one account the copy of another', async () => {
    const first = createTestQueryClient();
    await start(first, ME);
    fill(first);
    await tick();
    stopQueryPersistence();

    const second = createTestQueryClient();
    await start(second, OTHER);
    expect(second.getQueryCache().getAll()).toHaveLength(0);
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });

  it('does not restore a copy that is older than 24 hours', async () => {
    const first = createTestQueryClient();
    await start(first);
    fill(first);
    await tick();
    stopQueryPersistence();
    jest.setSystemTime(Date.now() + SAVED_MAX_AGE_MS + 60_000);

    const second = createTestQueryClient();
    await start(second);
    expect(second.getQueryCache().getAll()).toHaveLength(0);
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });

  it('does not restore a copy from another app version', async () => {
    const first = createTestQueryClient();
    await start(first);
    fill(first);
    await tick();
    stopQueryPersistence();
    mockVersion = '1.0.1';

    const second = createTestQueryClient();
    await start(second);
    expect(second.getQueryCache().getAll()).toHaveLength(0);
  });

  it('starts empty when the saved copy is unreadable', async () => {
    for (const bad of ['{not json', 'null', '[]', '{"timestamp":1}', '"text"']) {
      await AsyncStorage.setItem(KEY, bad);
      const client = createTestQueryClient();
      await start(client);
      expect(client.getQueryCache().getAll()).toHaveLength(0);
      stopQueryPersistence();
      expect(await AsyncStorage.getItem(KEY)).toBeNull();
    }
  });

  it('drops a saved copy that was changed to hold something not on the list', async () => {
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({
        timestamp: Date.now(),
        buster: `1:${ME}:${mockVersion}:7`,
        clientState: {
          mutations: [],
          queries: [
            {
              queryKey: ['friendLocations', ME],
              queryHash: 'h',
              state: { status: 'success', data: [{ lat: 1 }] },
            },
          ],
        },
      }),
    );
    const client = createTestQueryClient();
    await start(client);
    expect(client.getQueryData(queryKeys.friendLocations(ME))).toBeUndefined();
  });

  it('does not renew the 24 hour limit at every save', async () => {
    const first = createTestQueryClient();
    await start(first);
    fill(first);
    await tick();
    stopQueryPersistence();

    jest.setSystemTime(Date.now() + 20 * HOUR_MS);
    const second = createTestQueryClient();
    await start(second);
    expect(second.getQueryCache().getAll()).toHaveLength(7);
    jest.setSystemTime(Date.now() + 5 * HOUR_MS);
    second.setQueryData(queryKeys.profile(ME), { ...card(ME, 'Mia'), bio: 'ny bio' });
    await tick();
    const blob = await saved();
    expect(blob!.clientState.queries.map((query) => query.queryKey[0])).toEqual(['profile']);
    stopQueryPersistence();

    jest.setSystemTime(Date.now() + HOUR_MS);
    const third = createTestQueryClient();
    await start(third);
    expect(third.getQueryCache().getAll()).toHaveLength(1);
    expect(third.getQueryData(queryKeys.profile(ME))).toBeDefined();
  });

  it('drops a query older than 24 hours when it is restored, even in a new blob', async () => {
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({
        timestamp: Date.now(),
        buster: `1:${ME}:${mockVersion}:7`,
        clientState: {
          mutations: [],
          queries: [
            {
              queryKey: queryKeys.friends(ME),
              queryHash: JSON.stringify(queryKeys.friends(ME)),
              state: {
                status: 'success',
                data: [friendship],
                dataUpdatedAt: Date.now() - SAVED_MAX_AGE_MS - 1000,
              },
            },
          ],
        },
      }),
    );
    const client = createTestQueryClient();
    await start(client);
    expect(client.getQueryData(queryKeys.friends(ME))).toBeUndefined();
  });

  it('saves a fixed set of state fields and no error details', async () => {
    const client = createTestQueryClient();
    await start(client);
    fill(client);
    client
      .getQueryCache()
      .find({ queryKey: queryKeys.friends(ME) })!
      .setState({
        fetchFailureReason: new Error('SERVERDETAIL jwt secret'),
        fetchMeta: { note: 'SERVERDETAIL' } as never,
        error: new Error('SERVERDETAIL'),
      });
    client.setQueryData(queryKeys.friends(ME), [friendship]);
    await tick();
    const text = (await AsyncStorage.getItem(KEY))!;
    expect(text).not.toContain('SERVERDETAIL');
    const state = (await saved())!.clientState.queries[0].state;
    expect(Object.keys(state).sort()).toEqual(
      [
        'data',
        'dataUpdateCount',
        'dataUpdatedAt',
        'error',
        'errorUpdateCount',
        'errorUpdatedAt',
        'fetchFailureCount',
        'fetchFailureReason',
        'fetchMeta',
        'fetchStatus',
        'isInvalidated',
        'status',
      ].sort(),
    );
  });

  it('lets the start go on when the storage never answers', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockImplementation(() => new Promise(() => {}));
    let done = false;
    void startQueryPersistence(createTestQueryClient(), ME).then(() => {
      done = true;
    });
    await tick(RESTORE_WAIT_MS - 100);
    expect(done).toBe(false);
    await tick(200);
    expect(done).toBe(true);
  });

  it('does not let a late restore overwrite fresher data', async () => {
    const first = createTestQueryClient();
    await start(first);
    fill(first);
    await tick();
    stopQueryPersistence();

    const real = AsyncStorage.getItem.bind(AsyncStorage);
    jest.spyOn(AsyncStorage, 'getItem').mockImplementation(async (key) => {
      const value = await real(key);
      await new Promise((resolve) => setTimeout(resolve, RESTORE_WAIT_MS + 1000));
      return value;
    });
    const second = createTestQueryClient();
    const ready = startQueryPersistence(second, ME);
    await tick(RESTORE_WAIT_MS + 100);
    await ready;
    jest.setSystemTime(Date.now() + 1000);
    second.setQueryData(queryKeys.profile(ME), { ...card(ME, 'Mia'), bio: 'fräsch' });
    await tick(2000);
    expect(second.getQueryData<{ bio: string }>(queryKeys.profile(ME))!.bio).toBe('fräsch');
    expect(second.getQueryData(queryKeys.friends(ME))).toBeDefined();
  });

  it('does not let a late restore land after a sign-out', async () => {
    const first = createTestQueryClient();
    await start(first);
    fill(first);
    await tick();
    stopQueryPersistence();

    const real = AsyncStorage.getItem.bind(AsyncStorage);
    jest.spyOn(AsyncStorage, 'getItem').mockImplementation(async (key) => {
      const value = await real(key);
      await new Promise((resolve) => setTimeout(resolve, RESTORE_WAIT_MS + 1000));
      return value;
    });
    const second = createTestQueryClient();
    const ready = startQueryPersistence(second, ME);
    await tick(RESTORE_WAIT_MS + 100);
    await ready;
    await wipeSavedQueries();
    await tick(3000);
    expect(second.getQueryCache().getAll()).toHaveLength(0);
    jest.restoreAllMocks();
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });

  it('saves at once after a person is forgotten, not two seconds later', async () => {
    const client = createTestQueryClient();
    await start(client);
    client.setQueryData(queryKeys.friends(ME), [friendship]);
    await tick(10);
    client.setQueryData(queryKeys.conversations(ME), [conversation()]);
    expect(await AsyncStorage.getItem(KEY)).not.toContain('Olle');
    forgetPerson(client, ME, OTHER);
    await tick(10);
    const text = (await AsyncStorage.getItem(KEY))!;
    expect(text).not.toContain('Olle');
    expect(text).toContain('"queryKey":["conversations"');
  });

  it('saves at once when the app goes to the background', async () => {
    const listeners: ((state: string) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation(((
      _type: string,
      listener: (state: string) => void,
    ) => {
      listeners.push(listener);
      return { remove: () => {} };
    }) as never);
    const client = createTestQueryClient();
    await start(client);
    client.setQueryData(queryKeys.friends(ME), [friendship]);
    await tick(10);
    client.setQueryData(queryKeys.profile(ME), { ...card(ME, 'Mia'), bio: 'sist' });
    expect(await AsyncStorage.getItem(KEY)).not.toContain('sist');
    listeners.forEach((listener) => listener('background'));
    await tick(10);
    expect(await AsyncStorage.getItem(KEY)).toContain('sist');
  });

  it('tries a failed wipe once more and reports it without user data', async () => {
    const client = createTestQueryClient();
    await start(client);
    fill(client);
    await tick();
    const remove = jest
      .spyOn(AsyncStorage, 'removeItem')
      .mockRejectedValueOnce(new Error('disk'))
      .mockRejectedValueOnce(new Error('disk'));
    await wipeSavedQueries();
    expect(remove).toHaveBeenCalledTimes(2);
    expect(mockReportError).toHaveBeenCalledTimes(1);
    const reported = mockReportError.mock.calls[0][0] as Error;
    expect(reported.message).not.toContain(ME);
    remove.mockRestore();
    await wipeSavedQueries();
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });

  it('does not report a wipe that worked on the second try', async () => {
    const remove = jest.spyOn(AsyncStorage, 'removeItem').mockRejectedValueOnce(new Error('disk'));
    await wipeSavedQueries();
    expect(remove).toHaveBeenCalledTimes(2);
    expect(mockReportError).not.toHaveBeenCalled();
  });
});

describe('forgetPerson', () => {
  it('takes a blocked person out of the saved lists at once', () => {
    const client = createTestQueryClient();
    fill(client);
    forgetPerson(client, ME, OTHER);
    expect(client.getQueryData<{ pages: unknown[][] }>(queryKeys.posts())!.pages[0]).toHaveLength(
      0,
    );
    expect(client.getQueryData<unknown[]>(queryKeys.conversations(ME))).toHaveLength(0);
    expect(client.getQueryData<unknown[]>(queryKeys.friends(ME))).toHaveLength(0);
  });
});
