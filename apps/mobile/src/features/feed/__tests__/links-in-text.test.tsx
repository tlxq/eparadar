import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/moderation/use-moderation-items', () => ({
  useModerationItems: () => () => [],
}));
jest.mock('@/features/feed/hooks', () => ({ useDeleteComment: () => jest.fn() }));
jest.mock('@/features/feed/components/reaction-bar', () => ({ ReactionBar: () => null }));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/components/image-viewer', () => ({
  ImageViewer: () => null,
  useImageViewer: () => ({ state: null, show: jest.fn(), close: jest.fn() }),
}));
jest.mock('@/hooks/use-signed-url', () => ({
  useSignedPhoto: () => ({ state: 'none', url: null, retry: jest.fn() }),
}));
jest.mock('@/store/person-sheet', () => ({ openCar: jest.fn(), openPerson: jest.fn() }));

import { PostItem } from '@/features/feed/components/post-item';
import { CommentList } from '@/features/feed/components/comment-list';
import type { Post, PostComment } from '@/features/feed/api';

const post = {
  id: 'p1',
  author_id: 'me',
  body: 'Läs https://example.com/bil nu',
  image_url: null,
  car_id: null,
  created_at: new Date().toISOString(),
  edited_at: null,
  author: null,
  car: null,
  reactions: [],
  place: null,
  comments: [{ count: 1 }],
} as unknown as Post;

describe('links in a post', () => {
  it('opens the address when it is tapped', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    await render(
      <QueryWrapper>
        <PostItem post={post} />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByRole('link'));
    expect(open).toHaveBeenCalledWith('https://example.com/bil');
  });
});

describe('links in a comment', () => {
  it('opens the address when it is tapped', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const comment = {
      id: 'c1',
      author_id: 'other',
      body: 'Se www.exempel.se.',
      created_at: new Date().toISOString(),
      author: null,
    } as unknown as PostComment;
    await render(
      <QueryWrapper>
        <CommentList post={post} comments={[comment]} onReply={jest.fn()} onRetry={jest.fn()} />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByRole('link'));
    expect(open).toHaveBeenCalledWith('https://www.exempel.se');
  });
});
