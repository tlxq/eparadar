import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { Photo } from '@/components/photo';
import { PHOTO_FADE_MS } from '@/lib/app-env';

type Seen = {
  source: { uri: string; cacheKey?: string };
  cachePolicy: string;
  transition: number;
  contentFit: string;
};
const seen: Seen[] = [];

jest.mock('expo-image', () => ({
  Image: (props: Seen) => {
    seen.push(props);
    return null;
  },
}));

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
});
