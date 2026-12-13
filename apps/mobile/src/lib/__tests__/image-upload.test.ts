import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockUpload = jest.fn(async (_path: string, _body: unknown, _options: unknown) => ({
  error: null,
}));

jest.mock('@/lib/supabase', () => ({
  supabase: { storage: { from: () => ({ upload: mockUpload }) } },
}));
jest.mock('expo-file-system/legacy', () => ({ readAsStringAsync: jest.fn(async () => 'AAAA') }));
jest.mock('base64-arraybuffer', () => ({ decode: () => new ArrayBuffer(3) }));

import { uploadAvatar } from '@/lib/image-upload';

beforeEach(() => {
  jest.clearAllMocks();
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
});
