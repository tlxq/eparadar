import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SpotPhotoStrip } from '@/features/map/spot-photo-strip';
import type { SpotPhoto } from '@/features/map/spots';
import { QueryWrapper } from '@/test-utils/query-client';

const mockBlockPerson = jest.fn<(id: string, name: string | null) => Promise<boolean>>();
const mockFetch = jest.fn<() => Promise<SpotPhoto[]>>();

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'dark' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: { children: unknown }) => children,
}));
jest.mock('@/components/image-viewer', () => {
  const actual = jest.requireActual<typeof import('@/components/image-viewer')>(
    '@/components/image-viewer',
  );
  return {
    ...actual,
    useImageViewer: () => {
      const viewer = actual.useImageViewer();
      return { ...viewer, show: (photos: never, index: number) => viewer.show(photos, index) };
    },
  };
});
jest.mock('@/features/moderation/use-block-person', () => ({
  useBlockPerson: () => mockBlockPerson,
}));
jest.mock('@/features/map/api', () => ({
  fetchSpotPhotos: () => mockFetch(),
  deleteSpotPhoto: jest.fn(),
}));
jest.mock('@/components/dropdown-menu', () => {
  const { Pressable, Text } = require('react-native');
  return {
    DropdownButton: ({
      items,
      accessibilityLabel,
    }: {
      items: { label: string; onPress: () => void }[];
      accessibilityLabel: string;
    }) => (
      <>
        <Text>{accessibilityLabel}</Text>
        {items.map((item) => (
          <Pressable key={item.label} onPress={item.onPress}>
            <Text>{item.label}</Text>
          </Pressable>
        ))}
      </>
    ),
  };
});

function photo(id: string, authorId: string, name: string | null): SpotPhoto {
  return {
    id,
    spot_id: 's1',
    author_id: authorId,
    path: `s1/${id}.jpg`,
    created_at: '2026-12-01T10:00:00Z',
    expires_at: '2026-12-02T10:00:00Z',
    url: `https://signed/s1/${id}.jpg`,
    author: name ? { display_name: name } : null,
  } as SpotPhoto;
}

async function renderStrip(photos: SpotPhoto[]) {
  mockFetch.mockResolvedValue(photos);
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
}

const mockOnReport = jest.fn();

async function openViewer(photos: SpotPhoto[]) {
  mockFetch.mockResolvedValue(photos);
  await render(
    <QueryWrapper>
      <SpotPhotoStrip
        spotId="s1"
        spotName="Max-rondellen"
        userId="me"
        spotCreatorId="creator"
        onReport={mockOnReport}
      />
    </QueryWrapper>,
  );
  await waitFor(() => expect(screen.getAllByRole('imagebutton')).toHaveLength(photos.length));
  await fireEvent.press(screen.getAllByRole('imagebutton')[0]);
}

describe('spot photo strip moderation', () => {
  it("offers report and block on someone else's photo and blocks by name", async () => {
    mockBlockPerson.mockResolvedValue(true);
    await renderStrip([photo('p1', 'kim', 'Kim')]);
    await waitFor(() => expect(screen.getByText('Rapportera')).toBeTruthy());
    fireEvent.press(screen.getByText('Blockera'));
    expect(mockBlockPerson).toHaveBeenCalledWith('kim', 'Kim');
  });

  it('falls back to the unnamed prompt when the author is not readable', async () => {
    mockBlockPerson.mockClear();
    mockBlockPerson.mockResolvedValue(true);
    await renderStrip([photo('p2', 'stranger', null)]);
    await waitFor(() => expect(screen.getByText('Blockera')).toBeTruthy());
    fireEvent.press(screen.getByText('Blockera'));
    expect(mockBlockPerson).toHaveBeenCalledWith('stranger', null);
  });

  it('offers neither on your own photo', async () => {
    await renderStrip([photo('p3', 'me', 'Jag')]);
    await waitFor(() => expect(screen.getAllByRole('imagebutton')).toHaveLength(1));
    expect(screen.queryByText('Rapportera')).toBeNull();
    expect(screen.queryByText('Blockera')).toBeNull();
  });
});

describe('spot photo viewer moderation', () => {
  it("offers report and block on someone else's photo, named when known", async () => {
    await openViewer([photo('p1', 'kim', 'Kim')]);
    expect(screen.getByLabelText('Rapportera bilden')).toBeTruthy();
    expect(screen.getByLabelText('Blockera Kim')).toBeTruthy();
  });

  it('blocks the author from the viewer', async () => {
    mockBlockPerson.mockClear();
    mockBlockPerson.mockResolvedValue(true);
    await openViewer([photo('p1', 'kim', 'Kim')]);
    await fireEvent.press(screen.getByLabelText('Blockera Kim'));
    expect(mockBlockPerson).toHaveBeenCalledWith('kim', 'Kim');
  });

  it('closes the viewer once the author is blocked, and keeps it when they are not', async () => {
    mockBlockPerson.mockClear();
    mockBlockPerson.mockResolvedValueOnce(false);
    await openViewer([photo('p1', 'kim', 'Kim')]);
    await fireEvent.press(screen.getByLabelText('Blockera Kim'));
    await waitFor(() => expect(mockBlockPerson).toHaveBeenCalled());
    expect(screen.getByLabelText('Rapportera bilden')).toBeTruthy();
    mockBlockPerson.mockResolvedValueOnce(true);
    await fireEvent.press(screen.getByLabelText('Blockera Kim'));
    await waitFor(() => expect(screen.queryByLabelText('Rapportera bilden')).toBeNull());
  });

  it('reports the photo from the viewer', async () => {
    mockOnReport.mockClear();
    await openViewer([photo('p1', 'kim', 'Kim')]);
    await fireEvent.press(screen.getByLabelText('Rapportera bilden'));
    expect(mockOnReport).toHaveBeenCalledWith(expect.objectContaining({ id: 'p1' }));
  });

  it('uses the unnamed label without a name', async () => {
    await openViewer([photo('p2', 'stranger', null)]);
    expect(screen.getByLabelText('Blockera personen')).toBeTruthy();
  });

  it('offers neither on your own photo, but lets you remove it', async () => {
    await openViewer([photo('p3', 'me', 'Jag')]);
    expect(screen.queryByLabelText('Rapportera bilden')).toBeNull();
    expect(screen.queryByLabelText(/^Blockera/)).toBeNull();
    expect(screen.getByLabelText('Ta bort bilden')).toBeTruthy();
  });
});
