import { jest } from '@jest/globals';

process.env.EXPO_PUBLIC_SUPABASE_URL ??= 'http://127.0.0.1:54321';
process.env.EXPO_PUBLIC_SUPABASE_KEY ??= 'sb_publishable_test';

jest.mock('@/lib/haptics');

jest.mock('react-native-reanimated', () => {
  const { FlatList, Image, ScrollView, View } =
    jest.requireActual<typeof import('react-native')>('react-native');

  type MockAnimation = {
    target: number;
    kind: 'timing' | 'spring';
    done?: (finished: boolean) => void;
  };
  type MockRunning = { animation: MockAnimation; finish: (finished: boolean) => void };

  const animations = {
    hold: false,
    running: [] as MockRunning[],
    finishAll() {
      [...animations.running].forEach((entry) => entry.finish(true));
    },
    cancelAll() {
      [...animations.running].forEach((entry) => entry.finish(false));
    },
    reset() {
      animations.hold = false;
      animations.running = [];
    },
  };

  const isAnimation = (value: unknown): value is MockAnimation =>
    typeof value === 'object' && value !== null && 'kind' in value && 'target' in value;

  function sharedValue(initial: number) {
    let current = initial;
    let running: MockRunning | null = null;
    const stop = () => {
      if (running) running.finish(false);
    };
    const assign = (next: number | MockAnimation) => {
      stop();
      if (!isAnimation(next)) {
        current = next;
        return;
      }
      if (!animations.hold) {
        current = next.target;
        next.done?.(true);
        return;
      }
      const entry: MockRunning = {
        animation: next,
        finish: (finished) => {
          if (running !== entry) return;
          running = null;
          animations.running = animations.running.filter((other) => other !== entry);
          if (finished) current = next.target;
          next.done?.(finished);
        },
      };
      running = entry;
      animations.running.push(entry);
    };
    return {
      get value() {
        return current;
      },
      set value(next: number | MockAnimation) {
        assign(next);
      },
      get: () => current,
      set: assign,
    };
  }

  const animation =
    (kind: 'timing' | 'spring') =>
    (target: number, _config?: unknown, done?: (finished: boolean) => void) => ({
      kind,
      target,
      done,
    });

  return {
    __esModule: true,
    __animations: animations,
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
    useSharedValue: (value: number) => {
      const { useRef } = jest.requireActual<typeof import('react')>('react');
      const ref = useRef<ReturnType<typeof sharedValue> | null>(null);
      if (ref.current === null) ref.current = sharedValue(value);
      return ref.current;
    },
    useAnimatedStyle: () => ({}),
    useDerivedValue: (compute: () => unknown) => ({
      get value() {
        return compute();
      },
    }),
    useAnimatedScrollHandler: () => () => {},
    useAnimatedReaction: () => {},
    useAnimatedProps: () => ({}),
    withRepeat: (value: number) => value,
    withTiming: animation('timing'),
    withSpring: animation('spring'),
    cancelAnimation: () => {},
  };
});

jest.mock('react-native-worklets', () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) => fn(...args),
}));

jest.mock('react-native-gesture-handler', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const blank = (): Record<string, unknown> => ({ enabled: true });
  const records = { Pan: blank(), Pinch: blank(), Tap: blank() };
  const recorded = ['enabled', 'onBegin', 'onStart', 'onUpdate', 'onChange', 'onEnd', 'onFinalize'];
  const recorder = (record: Record<string, unknown>): unknown => {
    const builder: unknown = new Proxy(
      {},
      {
        get: (_target, key: string) => (value: unknown) => {
          if (recorded.includes(key)) Object.assign(record, { [key]: value });
          return builder;
        },
      },
    );
    return builder;
  };
  const chain = (): unknown =>
    new Proxy(() => undefined, { get: () => chain, apply: () => chain() });
  return {
    __pan: records.Pan,
    __pinch: records.Pinch,
    __tap: records.Tap,
    Gesture: new Proxy(
      {},
      {
        get: (_target, key: string) => () => {
          if (key !== 'Pan' && key !== 'Pinch' && key !== 'Tap') return chain();
          const record = records[key];
          for (const name of recorded) record[name] = undefined;
          record.enabled = true;
          return recorder(record);
        },
      },
    ),
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
    GestureHandlerRootView: View,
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

jest.mock('@react-native-firebase/app', () => ({ getApps: () => [] }));
jest.mock('@react-native-firebase/crashlytics', () => ({
  getCrashlytics: () => 'crashlytics',
  recordError: () => {},
}));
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
