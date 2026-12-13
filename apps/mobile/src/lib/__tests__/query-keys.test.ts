import { describe, expect, it } from '@jest/globals';

import { queryKeys } from '@/lib/query-keys';
import { createTestQueryClient } from '@/test-utils/query-client';

describe('queryKeys.allCars', () => {
  it('matches both the cars list and a single car but not other keys', () => {
    const client = createTestQueryClient();
    client.setQueryData(queryKeys.cars('u1'), []);
    client.setQueryData(queryKeys.car('c1'), {});
    client.setQueryData(queryKeys.carPosts('c1'), []);

    const matched = client
      .getQueryCache()
      .findAll({ queryKey: queryKeys.allCars() })
      .map((q) => q.queryKey);

    expect(matched).toEqual([queryKeys.cars('u1'), queryKeys.car('c1')]);
  });
});
