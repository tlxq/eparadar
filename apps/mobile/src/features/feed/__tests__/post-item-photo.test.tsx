import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { ReactTestRendererJSON } from 'react-test-renderer';

import type { SignedPhoto } from '@/hooks/use-signed-url';
import type { Post } from '@/features/feed/api';

let mockPhoto: SignedPhoto = { state: 'pending', url: null };

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/hooks/use-signed-url', () => ({ useSignedPhoto: () => mockPhoto }));
jest.mock('@/features/feed/components/reaction-bar', () => ({ ReactionBar: () => null }));
jest.mock('@/components/avatar', () => ({ Avatar: () => null }));
jest.mock('@/store/person-sheet', () => ({ openCar: jest.fn(), openPerson: jest.fn() }));

import { PostItem } from '@/features/feed/components/post-item';

const post = {
  id: 'p1',
  author_id: 'kim',
  body: 'Hej',
  image_url: 'kim/p1.jpg',
  car_id: null,
  created_at: new Date().toISOString(),
  edited_at: null,
  author: { id: 'kim', display_name: 'Kim' },
  car: null,
  reactions: [],
  place: null,
  comments: [{ count: 0 }],
} as unknown as Post;

function boxes(node: ReactTestRendererJSON | ReactTestRendererJSON[] | null): number {
  if (!node) return 0;
  if (Array.isArray(node)) return node.reduce((sum, child) => sum + boxes(child), 0);
  const style = StyleSheet.flatten(node.props.style as never) as { aspectRatio?: number } | null;
  const own = style?.aspectRatio === 4 / 3 ? 1 : 0;
  const children = (node.children ?? []).filter(
    (child): child is ReactTestRendererJSON => typeof child !== 'string',
  );
  return own + boxes(children);
}

async function renderPost(photo: SignedPhoto) {
  mockPhoto = photo;
  const ui = await render(<PostItem post={post} />);
  return ui;
}

describe('a post while its photo loads', () => {
  it('keeps the 4:3 space with a placeholder and no photo button', async () => {
    const ui = await renderPost({ state: 'pending', url: null });
    expect(boxes(ui.toJSON())).toBe(1);
    expect(ui.queryByRole('imagebutton')).toBeNull();
  });

  it('keeps the 4:3 space when the photo fails, and the text stays', async () => {
    const ui = await renderPost({ state: 'failed', url: null });
    expect(boxes(ui.toJSON())).toBe(1);
    expect(ui.queryByRole('imagebutton')).toBeNull();
    expect(ui.getByText('Hej')).toBeTruthy();
  });

  it('shows the photo as a button once the link is ready', async () => {
    const ui = await renderPost({ state: 'ready', url: 'https://signed/p1' });
    expect(ui.getByRole('imagebutton')).toBeTruthy();
  });
});
