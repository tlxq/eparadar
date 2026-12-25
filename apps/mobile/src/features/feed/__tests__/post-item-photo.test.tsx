import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import type { SignedPhoto } from '@/hooks/use-signed-url';
import type { Post } from '@/features/feed/api';

type Json = {
  props: { style?: unknown };
  children: (Json | string)[] | null;
};

const mockRetry = jest.fn();
let mockPhoto: SignedPhoto = { state: 'pending', url: null, retry: mockRetry };

let mockImageProps: { onError?: (event: unknown) => void } = {};
jest.mock('expo-image', () => ({
  Image: (props: typeof mockImageProps) => {
    mockImageProps = props;
    return null;
  },
}));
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

function boxes(node: Json | Json[] | null): number {
  if (!node) return 0;
  if (Array.isArray(node)) return node.reduce((sum, child) => sum + boxes(child), 0);
  const style = StyleSheet.flatten(node.props.style as never) as { aspectRatio?: number } | null;
  const own = style?.aspectRatio === 4 / 3 ? 1 : 0;
  const children = (node.children ?? []).filter(
    (child): child is Json => typeof child !== 'string',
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
    const ui = await renderPost({ state: 'pending', url: null, retry: mockRetry });
    expect(boxes(ui.toJSON())).toBe(1);
    expect(ui.queryByRole('imagebutton')).toBeNull();
  });

  it('keeps the 4:3 space when the photo fails, and the text stays', async () => {
    const ui = await renderPost({ state: 'failed', url: null, retry: mockRetry });
    expect(boxes(ui.toJSON())).toBe(1);
    expect(ui.queryByRole('imagebutton')).toBeNull();
    expect(ui.getByText('Hej')).toBeTruthy();
  });

  it('says the photo could not be loaded and tries again on tap', async () => {
    mockRetry.mockClear();
    const ui = await renderPost({ state: 'failed', url: null, retry: mockRetry });
    await fireEvent.press(ui.getByLabelText('Bilden kunde inte laddas. Tryck för att testa igen.'));
    expect(ui.getByText('Bilden kunde inte laddas')).toBeTruthy();
    expect(mockRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the same state when the link works but the picture fails, and loads it again', async () => {
    mockRetry.mockClear();
    const ui = await renderPost({ state: 'ready', url: 'https://signed/p1', retry: mockRetry });
    expect(ui.queryByText('Bilden kunde inte laddas')).toBeNull();
    await act(async () => mockImageProps.onError?.({ error: 'x' }));
    expect(ui.getByText('Bilden kunde inte laddas')).toBeTruthy();
    await fireEvent.press(ui.getByLabelText('Bilden kunde inte laddas. Tryck för att testa igen.'));
    expect(mockRetry).toHaveBeenCalledTimes(1);
    expect(ui.queryByText('Bilden kunde inte laddas')).toBeNull();
    expect(ui.getByRole('imagebutton')).toBeTruthy();
  });

  it('shows the photo as a button once the link is ready', async () => {
    const ui = await renderPost({ state: 'ready', url: 'https://signed/p1', retry: mockRetry });
    expect(ui.getByRole('imagebutton')).toBeTruthy();
  });
});
