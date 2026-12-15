import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockUpload = jest.fn(async (_path: string, _body: unknown, _options: unknown) => ({
  error: null,
}));

jest.mock('@/lib/supabase', () => ({
  supabase: { storage: { from: () => ({ upload: mockUpload }) } },
}));
jest.mock('expo-file-system/legacy', () => ({ readAsStringAsync: jest.fn(async () => 'AAAA') }));
jest.mock('base64-arraybuffer', () => ({ decode: () => new ArrayBuffer(3) }));

const platform = { ON_WEB: false };
jest.mock('@/lib/platform', () => ({
  get ON_WEB() {
    return platform.ON_WEB;
  },
}));

import { uploadAvatar } from '@/lib/image-upload';

beforeEach(() => {
  jest.clearAllMocks();
  platform.ON_WEB = false;
});

describe('uploadAvatar', () => {
  it('uploads without upsert, which the storage service cannot do without its dropped index', async () => {
    const path = await uploadAvatar('u1', 'file:///a/photo.png');

    expect(path).toMatch(/^u1\/avatar-\d+\.png$/);
    expect(mockUpload).toHaveBeenCalledWith(path, expect.anything(), {
      contentType: 'image/png',
      upsert: false,
    });
  });

  it('labels a webp from the phone as webp', async () => {
    const path = await uploadAvatar('u1', 'file:///a/photo.webp');

    expect(path).toMatch(/\.webp$/);
    expect(mockUpload).toHaveBeenCalledWith(path, expect.anything(), {
      contentType: 'image/webp',
      upsert: false,
    });
  });

  it('takes the type from the file on the web, where the picker gives a data link', async () => {
    platform.ON_WEB = true;
    const blob = new Blob(['x'], { type: 'image/png' });
    const fetchMock = jest.fn(async () => ({ blob: async () => blob }));
    global.fetch = fetchMock as unknown as typeof fetch;

    const path = await uploadAvatar('u1', 'data:image/png;base64,iVBORw0KGgo');

    expect(path).toMatch(/^u1\/avatar-\d+\.png$/);
    expect(mockUpload).toHaveBeenCalledWith(path, blob, {
      contentType: 'image/png',
      upsert: false,
    });
  });
});
