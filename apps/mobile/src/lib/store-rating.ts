import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { Platform } from 'react-native';

const RATING_KEY = 'store-rating';
const MEETUPS_BEFORE_ASK = 3;
const DAYS_BEFORE_ASK = 5;
export const ASK_INTERVAL_MS = 90 * 24 * 60 * 60 * 1000;

type RatingState = {
  days: string[];
  meetups: string[];
  lastAskedAt: number | null;
};

const EMPTY: RatingState = { days: [], meetups: [], lastAskedAt: null };

async function load(): Promise<RatingState> {
  try {
    const raw = await AsyncStorage.getItem(RATING_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<RatingState>;
    return {
      days: Array.isArray(parsed.days) ? parsed.days : [],
      meetups: Array.isArray(parsed.meetups) ? parsed.meetups : [],
      lastAskedAt: typeof parsed.lastAskedAt === 'number' ? parsed.lastAskedAt : null,
    };
  } catch {
    return EMPTY;
  }
}

function dayKey(now: Date) {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function isDue(state: RatingState, now: number) {
  const enough = state.meetups.length >= MEETUPS_BEFORE_ASK || state.days.length >= DAYS_BEFORE_ASK;
  if (!enough || state.days.length < 2) return false;
  return state.lastAskedAt === null || now - state.lastAskedAt >= ASK_INTERVAL_MS;
}

async function askIfDue(state: RatingState, now: number): Promise<RatingState> {
  if (Platform.OS === 'web' || !isDue(state, now)) return state;
  try {
    if (!(await StoreReview.isAvailableAsync())) return state;
    await StoreReview.requestReview();
  } catch {
    return state;
  }
  return { ...state, lastAskedAt: now };
}

async function update(change: (state: RatingState) => RatingState, now: Date) {
  try {
    const next = await askIfDue(change(await load()), now.getTime());
    await AsyncStorage.setItem(RATING_KEY, JSON.stringify(next));
  } catch {
    return;
  }
}

export function recordAppDay(now: Date = new Date()): Promise<void> {
  const key = dayKey(now);
  return update(
    (state) => ({
      ...state,
      days: (state.days.includes(key) ? state.days : [...state.days, key]).slice(-DAYS_BEFORE_ASK),
    }),
    now,
  );
}

export function recordMeetupJoined(meetupId: string, now: Date = new Date()): Promise<void> {
  return update(
    (state) => ({
      ...state,
      meetups: (state.meetups.includes(meetupId)
        ? state.meetups
        : [...state.meetups, meetupId]
      ).slice(-MEETUPS_BEFORE_ASK),
    }),
    now,
  );
}
