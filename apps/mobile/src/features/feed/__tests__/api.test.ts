import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { fakeQuery as query } from '@/test-utils/supabase-query';

const mockRemove = jest.fn(async (_paths: string[]) => ({ error: null }));
const mockSign = jest.fn(async (paths: string[], _ttl: number) => ({
  data: paths.map((path) => ({ path, signedUrl: `https://signed/${path}` })),
  error: null,
}));
const mockFrom = jest.fn((_table: string) => query({ data: null, error: null }));
const mockGetUser = jest.fn(async () => ({
  data: { user: { id: 'me' } as { id: string } | null },
  error: null,
}));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => mockFrom(table),
    auth: { getUser: () => mockGetUser() },
    storage: {
      from: () => ({
        remove: (paths: string[]) => mockRemove(paths),
        createSignedUrls: (paths: string[], ttl: number) => mockSign(paths, ttl),
      }),
    },
  },
}));

import {
  addComment,
  addPostReaction,
  commentCount,
  createPost,
  deleteComment,
  deletePost,
  fetchPosts,
} from '@/features/feed/api';

const failure = { code: '42501', message: 'denied' };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('addPostReaction', () => {
  it('treats a reaction that is already there as added', async () => {
    mockFrom.mockReturnValueOnce(query({ error: { code: '23505' } }));
    await expect(addPostReaction('p1', 'me', '🔥')).resolves.toBeUndefined();
  });

  it('fails on any other error', async () => {
    mockFrom.mockReturnValueOnce(query({ error: failure }));
    await expect(addPostReaction('p1', 'me', '🔥')).rejects.toEqual(failure);
  });
});

describe('fetchPosts', () => {
  it('signs the pictures in one call and leaves posts without one alone', async () => {
    mockFrom.mockReturnValueOnce(
      query({
        data: [
          { id: 'a', image_url: 'me/a.jpg' },
          { id: 'b', image_url: null },
        ],
        error: null,
      }),
    );
    const posts = await fetchPosts();
    expect(mockSign).toHaveBeenCalledTimes(1);
    expect(mockSign.mock.calls[0]?.[0]).toEqual(['me/a.jpg']);
    expect(posts.map((post) => post.image_signed_url)).toEqual(['https://signed/me/a.jpg', null]);
  });

  it('asks for no signed links when no post has a picture', async () => {
    mockFrom.mockReturnValueOnce(query({ data: [{ id: 'b', image_url: null }], error: null }));
    await fetchPosts();
    expect(mockSign).not.toHaveBeenCalled();
  });
});

describe('createPost', () => {
  it('refuses when nobody is signed in', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    await expect(createPost({ body: 'hej', carId: null })).rejects.toThrow(
      'Du måste vara inloggad.',
    );
    expect(mockFrom).not.toHaveBeenCalled();
  });
});

describe('deletePost', () => {
  it('removes the picture after the post is gone', async () => {
    mockFrom.mockReturnValueOnce(query({ data: [{ id: 'p1' }], error: null }));
    await deletePost({ id: 'p1', image_url: 'me/a.jpg' });
    expect(mockRemove).toHaveBeenCalledWith(['me/a.jpg']);
  });

  it('keeps the picture when the post was not deleted', async () => {
    mockFrom.mockReturnValueOnce(query({ data: [], error: null }));
    await expect(deletePost({ id: 'p1', image_url: 'me/a.jpg' })).rejects.toThrow();
    expect(mockRemove).not.toHaveBeenCalled();
  });
});

describe('comments', () => {
  it('reads the count from the post', () => {
    expect(commentCount({ comments: [{ count: 3 }] })).toBe(3);
    expect(commentCount({ comments: [] })).toBe(0);
  });

  it('saves a comment in post_comments', async () => {
    mockFrom.mockReturnValueOnce(query({ error: null }));
    await addComment({ postId: 'p1', authorId: 'me', body: '  hej  ' });
    expect(mockFrom).toHaveBeenCalledWith('post_comments');
  });

  it('throws when saving or deleting fails', async () => {
    mockFrom.mockReturnValueOnce(query({ error: failure }));
    await expect(addComment({ postId: 'p1', authorId: 'me', body: 'hej' })).rejects.toBeDefined();
    mockFrom.mockReturnValueOnce(query({ error: failure }));
    await expect(deleteComment('c1')).rejects.toBeDefined();
  });
});
