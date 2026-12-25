import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import type { SignedPhoto } from '@/hooks/use-signed-url';
import type { Post } from '@/features/feed/api';

const mockRetry = jest.fn();
let mockPhoto: SignedPhoto = { state: 'failed', url: null, retry: mockRetry };

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/hooks/use-signed-url', () => ({ useSignedPhoto: () => mockPhoto }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
jest.mock('@/features/feed/components/post-item', () => ({ PostItem: () => null }));
jest.mock('@/features/feed/components/post-actions-sheet', () => ({
  usePostActions: () => () => [],
}));
jest.mock('@/components/action-sheet', () => ({ ActionSheet: () => null }));

import { PostGrid } from '@/features/profile/components/post-grid';

function post(body: string | null): Post {
  return {
    id: 'p1',
    author_id: 'me',
    body,
    image_url: 'me/p1.jpg',
    car: null,
  } as unknown as Post;
}

describe('the profile grid when a photo could not be loaded', () => {
  it('shows the failed state in a photo-only tile and tries again on tap', async () => {
    mockRetry.mockClear();
    mockPhoto = { state: 'failed', url: null, retry: mockRetry };
    const ui = await render(<PostGrid posts={[post(null)]} />);
    expect(ui.getByText('Bilden kunde inte laddas')).toBeTruthy();
    await fireEvent.press(ui.getByLabelText('Bilden kunde inte laddas. Tryck för att testa igen.'));
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  it('keeps showing the text when the post has one', async () => {
    mockPhoto = { state: 'failed', url: null, retry: mockRetry };
    const ui = await render(<PostGrid posts={[post('Hej')]} />);
    expect(ui.getByText('Hej')).toBeTruthy();
    expect(ui.queryByText('Bilden kunde inte laddas')).toBeNull();
  });
});
