import { describe, expect, it, jest } from '@jest/globals';

const steps: string[] = [];

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('expo-constants', () => ({ expoConfig: { extra: { eas: { projectId: 'p' } } } }));
jest.mock('expo-router', () => ({
  router: {
    navigate: (path: string) => steps.push(`navigate ${path}`),
    push: (path: string) => steps.push(`push ${path}`),
  },
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  setNotificationHandler: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
  getLastNotificationResponse: () => ({
    notification: { request: { content: { data: { type: 'message', conversationId: 'c1' } } } },
  }),
}));

import { setNotificationNavigationReady } from '@/lib/push-notifications';

describe('a chat push opened from a cold start', () => {
  it('puts the chat list under the chat, so Back lands on Chatt', () => {
    setNotificationNavigationReady(true);
    expect(steps).toEqual(['navigate /chat', 'push /chat/c1']);
  });
});
