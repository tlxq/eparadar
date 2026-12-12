import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import { SpotPhotoStrip } from '@/features/map/spot-photo-strip';
import { SpotPhotoViewer } from '@/features/map/spot-photo-viewer';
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
jest.mock('@/features/moderation/use-block-person', () => ({
  useBlockPerson: () => mockBlockPerson,
}));
jest.mock('@/features/map/spots', () => ({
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
    url: null,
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

function renderViewer(current: SpotPhoto) {
  return render(
    <SpotPhotoViewer
      photos={[current]}
      spotName="Max-rondellen"
      startIndex={0}
      userId="me"
      spotCreatorId="creator"
      onClose={jest.fn()}
      onRemove={jest.fn()}
      onReport={jest.fn()}
      onBlock={jest.fn()}
    />,
  );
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
    await renderViewer(photo('p1', 'kim', 'Kim'));
    expect(screen.getByLabelText('Rapportera bilden')).toBeTruthy();
    expect(screen.getByLabelText('Blockera Kim')).toBeTruthy();
  });

  it('uses the unnamed label without a name', async () => {
    await renderViewer(photo('p2', 'stranger', null));
    expect(screen.getByLabelText('Blockera personen')).toBeTruthy();
  });

  it('offers neither on your own photo', async () => {
    await renderViewer(photo('p3', 'me', 'Jag'));
    expect(screen.queryByLabelText('Rapportera bilden')).toBeNull();
    expect(screen.queryByLabelText(/^Blockera/)).toBeNull();
  });
});
