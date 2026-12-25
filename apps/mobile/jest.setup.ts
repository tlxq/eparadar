import { jest } from '@jest/globals';

process.env.EXPO_PUBLIC_SUPABASE_URL ??= 'http://127.0.0.1:54321';
process.env.EXPO_PUBLIC_SUPABASE_KEY ??= 'sb_publishable_test';

jest.mock('@/lib/haptics');

jest.mock('react-native-reanimated', () => {
  const { FlatList, Image, ScrollView, View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  return {
    __esModule: true,
    default: {
      FlatList,
      Image,
      ScrollView,
      View,
      createAnimatedComponent: <T>(component: T) => component,
    },
    Easing: {
      linear: (value: number) => value,
      bezierFn: () => Object.assign((value: number) => value, { __workletHash: 1 }),
    },
    isWorkletFunction: (value: unknown) => typeof value === 'function' && '__workletHash' in value,
    Extrapolation: { CLAMP: 'clamp' },
    interpolate: (value: number, input: number[], output: number[]) =>
      value <= input[0] ? output[0] : output[output.length - 1],
    useSharedValue: (value: number) => ({ value }),
    useAnimatedStyle: () => ({}),
    useDerivedValue: (compute: () => unknown) => ({
      get value() {
        return compute();
      },
    }),
    useAnimatedScrollHandler: () => () => {},
    useAnimatedReaction: () => {},
    runOnJS: <T>(fn: T) => fn,
    useAnimatedProps: () => ({}),
    withRepeat: (value: number) => value,
    withTiming: (value: number) => value,
    cancelAnimation: () => {},
  };
});

jest.mock('expo-video', () => ({
  useVideoPlayer: () => ({ play: () => {}, pause: () => {}, currentTime: 0 }),
  VideoView: () => null,
}));

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('expo-network', () => ({
  ...jest.requireActual<object>('expo-network'),
  getNetworkStateAsync: async () => ({ isConnected: true, isInternetReachable: true }),
  addNetworkStateListener: () => ({ remove: () => {} }),
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: async (key: string) => store.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: async (key: string) => {
      store.delete(key);
    },
    clear: async () => {
      store.clear();
    },
    getAllKeys: async () => [...store.keys()],
  };
  return { __esModule: true, default: storage, ...storage };
});

jest.mock('expo-notifications/build/NotificationsHandlerModule', () => ({
  __esModule: true,
  default: { addListener: () => ({ remove: () => {} }), handleNotificationAsync: async () => {} },
}));
