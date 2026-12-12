import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';

import { ASK_INTERVAL_MS, recordAppDay, recordMeetupJoined } from '../store-rating';

jest.mock('expo-store-review', () => ({
  isAvailableAsync: jest.fn(),
  requestReview: jest.fn(),
}));

const isAvailable = StoreReview.isAvailableAsync as jest.MockedFunction<
  typeof StoreReview.isAvailableAsync
>;
const requestReview = StoreReview.requestReview as jest.MockedFunction<
  typeof StoreReview.requestReview
>;

const day = (n: number) => new Date(2027, 0, n, 12);

async function useAppOnDays(days: number[]) {
  for (const n of days) await recordAppDay(day(n));
}

describe('store rating prompt', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    isAvailable.mockReset().mockResolvedValue(true);
    requestReview.mockReset().mockResolvedValue(undefined);
  });

  it('never asks on the first open', async () => {
    await recordAppDay(day(1));
    expect(requestReview).not.toHaveBeenCalled();
  });

  it('never asks on the first day even after three häng', async () => {
    await recordAppDay(day(1));
    for (const id of ['a', 'b', 'c']) await recordMeetupJoined(id, day(1));
    expect(requestReview).not.toHaveBeenCalled();
  });

  it('asks on the 5th distinct day', async () => {
    await useAppOnDays([1, 1, 2, 3, 4]);
    expect(requestReview).not.toHaveBeenCalled();
    await recordAppDay(day(5));
    expect(requestReview).toHaveBeenCalledTimes(1);
  });

  it('asks after the 3rd distinct häng joined', async () => {
    await useAppOnDays([1, 2]);
    await recordMeetupJoined('a', day(2));
    await recordMeetupJoined('a', day(2));
    await recordMeetupJoined('b', day(2));
    expect(requestReview).not.toHaveBeenCalled();
    await recordMeetupJoined('c', day(2));
    expect(requestReview).toHaveBeenCalledTimes(1);
  });

  it('asks at most once every 90 days', async () => {
    await useAppOnDays([1, 2, 3, 4, 5]);
    expect(requestReview).toHaveBeenCalledTimes(1);
    await recordAppDay(day(6));
    await recordMeetupJoined('a', day(6));
    expect(requestReview).toHaveBeenCalledTimes(1);
    await recordAppDay(new Date(day(5).getTime() + ASK_INTERVAL_MS + 1000));
    expect(requestReview).toHaveBeenCalledTimes(2);
  });

  it('keeps its turn when the store prompt is unavailable', async () => {
    isAvailable.mockResolvedValue(false);
    await useAppOnDays([1, 2, 3, 4, 5]);
    expect(requestReview).not.toHaveBeenCalled();
    isAvailable.mockResolvedValue(true);
    await recordAppDay(day(6));
    expect(requestReview).toHaveBeenCalledTimes(1);
  });
});
