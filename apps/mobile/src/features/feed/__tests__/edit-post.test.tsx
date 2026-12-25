import { describe, expect, it, jest } from '@jest/globals';
import { render, renderHook } from '@testing-library/react-native';

import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (arg: unknown) => mockPush(arg) } }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  useModerationItems: () => () => [],
}));
jest.mock('@/features/feed/components/reaction-bar', () => ({ ReactionBar: () => null }));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/components/image-viewer', () => ({
  ImageViewer: () => null,
  useImageViewer: () => ({ state: null, show: jest.fn(), close: jest.fn() }),
}));
jest.mock('@/store/person-sheet', () => ({ openCar: jest.fn(), openPerson: jest.fn() }));

import { PostItem } from '@/features/feed/components/post-item';
import { usePostActions } from '@/features/feed/components/post-actions-sheet';
import type { Post } from '@/features/feed/api';

function post(patch: Partial<Post>): Post {
  return {
    id: 'p1',
    author_id: 'me',
    body: 'Hej',
    image_url: null,
    car_id: null,
    created_at: new Date().toISOString(),
    edited_at: null,
    author: null,
    car: null,
    reactions: [],
    place: null,
    comments: [{ count: 0 }],
    ...patch,
  } as Post;
}

describe('editing your own post', () => {
  it('offers Redigera on your own post and opens the composer on it', async () => {
    const { result } = await renderHook(() => usePostActions(), { wrapper: QueryWrapper });
    const labels = result.current(post({})).map((a) => a.label);
    expect(labels).toEqual(['Skicka i chatt', 'Redigera', 'Radera inlägg']);
    result
      .current(post({}))
      .find((a) => a.label === 'Redigera')!
      .onPress();
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/post/new', params: { edit: 'p1' } });
  });

  it('does not offer Redigera on someone else’s post', async () => {
    const { result } = await renderHook(() => usePostActions(), { wrapper: QueryWrapper });
    const labels = result.current(post({ author_id: 'other' })).map((a) => a.label);
    expect(labels).not.toContain('Redigera');
  });

  it('marks an edited post as ändrad next to its time', async () => {
    const edited = await render(
      <QueryWrapper>
        <PostItem post={post({ edited_at: new Date().toISOString() })} />
      </QueryWrapper>,
    );
    expect(edited.getByText(/· ändrad$/)).toBeTruthy();
    const plain = await render(
      <QueryWrapper>
        <PostItem post={post({})} />
      </QueryWrapper>,
    );
    expect(plain.queryByText(/ändrad/)).toBeNull();
  });
});
