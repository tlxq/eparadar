import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SpotPhotoStrip } from '@/features/map/spot-photo-strip';
import type { SpotPhoto } from '@/features/map/spots';
import { QueryWrapper } from '@/test-utils/query-client';

const mockFetch = jest.fn<() => Promise<SpotPhoto[]>>();
const mockSeen: { url: string; memoryOnly?: boolean }[] = [];

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'dark' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: unknown }) => children,
}));
jest.mock('@/components/photo', () => ({
  Photo: (props: { url: string; memoryOnly?: boolean }) => {
    mockSeen.push({ url: props.url, memoryOnly: props.memoryOnly });
    return null;
  },
}));
jest.mock('@/features/map/api', () => ({
  deleteSpotPhoto: jest.fn(),
  fetchSpotPhotos: () => mockFetch(),
}));

describe('spot photo cache', () => {
  it('keeps the thumbnails and the viewer photo in memory only', async () => {
    mockFetch.mockResolvedValue([
      {
        id: 'p1',
        spot_id: 's1',
        author_id: 'kim',
        path: 's1/p1.jpg',
        url: 'https://signed/p1',
        author: { display_name: 'Kim' },
      } as SpotPhoto,
    ]);
    await render(
      <QueryWrapper>
        <SpotPhotoStrip
          spotId="s1"
          spotName="Max-rondellen"
          userId="me"
          spotCreatorId="creator"
          onReport={jest.fn()}
        />
      </QueryWrapper>,
    );
    await waitFor(() => expect(screen.getAllByRole('imagebutton')).toHaveLength(1));
    await fireEvent.press(screen.getAllByRole('imagebutton')[0]);
    await waitFor(() => expect(screen.getByLabelText('Stäng')).toBeTruthy());
    expect(mockSeen.length).toBeGreaterThanOrEqual(2);
    expect(mockSeen.every((photo) => photo.memoryOnly === true)).toBe(true);
  });
});
