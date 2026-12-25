import { describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';

import { Photo } from '@/components/photo';
import { PHOTO_FADE_MS } from '@/lib/app-env';

type Seen = {
  source: { uri: string; cacheKey?: string };
  cachePolicy: string;
  transition: number;
  contentFit: string;
};
const seen: Seen[] = [];
let mounts = 0;
let mockLast: Seen & { onError?: (event: unknown) => void };

jest.mock('expo-image', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    Image: (props: Seen) => {
      seen.push(props);
      mockLast = props;
      useEffect(() => {
        mounts += 1;
      }, []);
      return null;
    },
  };
});

describe('Photo', () => {
  it('keeps the cache key from the storage path when the signed link changes', async () => {
    seen.length = 0;
    const ui = await render(<Photo url="https://signed/one?token=a" cacheKey="me/a.jpg" />);
    await ui.rerender(<Photo url="https://signed/one?token=b" cacheKey="me/a.jpg" />);
    const first = seen[0].source;
    const last = seen[seen.length - 1].source;
    expect(first.uri).not.toBe(last.uri);
    expect(first.cacheKey).toBe('me/a.jpg');
    expect(last.cacheKey).toBe('me/a.jpg');
  });

  it('keeps photos on disk and fades them in', async () => {
    seen.length = 0;
    await render(<Photo url="https://signed/x" cacheKey="me/a.jpg" />);
    expect(seen[0].cachePolicy).toBe('disk');
    expect(seen[0].transition).toBe(PHOTO_FADE_MS);
    expect(seen[0].contentFit).toBe('cover');
  });

  it('keeps a photo that expires in memory only', async () => {
    seen.length = 0;
    await render(<Photo url="https://signed/x" cacheKey="s1/a.jpg" memoryOnly />);
    expect(seen[0].cachePolicy).toBe('memory');
  });

  it('has no cache key when none is given', async () => {
    seen.length = 0;
    await render(<Photo url="https://signed/x" cacheKey={null} />);
    expect(seen[0].source.cacheKey).toBeUndefined();
  });

  it('shows nothing extra when a picture fails and no failed state is asked for', async () => {
    const ui = await render(<Photo url="https://signed/x" cacheKey="me/a.jpg" />);
    await act(async () => mockLast.onError?.({ error: 'x' }));
    expect(ui.queryByText('Bilden kunde inte laddas')).toBeNull();
  });

  it('shows the failed state when the picture fails, and loads it again on tap', async () => {
    mounts = 0;
    const onRetry = jest.fn();
    const ui = await render(
      <Photo url="https://signed/x" cacheKey="me/a.jpg" failure="box" onRetry={onRetry} />,
    );
    expect(mounts).toBe(1);
    await act(async () => mockLast.onError?.({ error: 'x' }));
    expect(ui.getByText('Bilden kunde inte laddas')).toBeTruthy();
    await fireEvent.press(ui.getByLabelText('Bilden kunde inte laddas. Tryck för att testa igen.'));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(ui.queryByText('Bilden kunde inte laddas')).toBeNull();
    expect(mounts).toBe(2);
  });

  it('forgets the failure when a new link arrives', async () => {
    const ui = await render(<Photo url="https://signed/one" failure="box" />);
    await act(async () => mockLast.onError?.({ error: 'x' }));
    expect(ui.getByText('Bilden kunde inte laddas')).toBeTruthy();
    await ui.rerender(<Photo url="https://signed/two" failure="box" />);
    expect(ui.queryByText('Bilden kunde inte laddas')).toBeNull();
  });
});
