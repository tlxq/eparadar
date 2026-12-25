import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { supabase } from '@/lib/supabase';

describe('the database client', () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
  });

  it('gives a failed read back at once, so only the query layer tries again', async () => {
    const fetchMock = jest.fn(() => Promise.reject(new TypeError('Network request failed')));
    global.fetch = fetchMock as unknown as typeof fetch;

    const { error } = await supabase.from('profiles').select('id');

    expect(error?.message).toContain('Network request failed');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
