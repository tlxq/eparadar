import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { t } from '@/i18n';
import { Colors } from '@/constants/theme';
import { confirm } from '@/lib/confirm';
import { supabase } from '@/lib/supabase';
import { ON_WEB } from '@/lib/platform';

export type NotificationKind = 'messages' | 'friend_requests' | 'meets' | 'comments';

const PROMPT_SHOWN_KEY = 'epaRadar/notificationPromptShown';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const PUSH_CHANNELS: {
  id: NotificationKind;
  name: string;
  description: string;
  importance: AndroidImportance;
}[] = [
  {
    id: 'messages',
    name: t('notificationSettings.messages'),
    description: t('notificationSettings.messagesHint'),
    importance: AndroidImportance.HIGH,
  },
  {
    id: 'friend_requests',
    name: t('notificationSettings.friendRequests'),
    description: t('notificationSettings.friendRequestsHint'),
    importance: AndroidImportance.DEFAULT,
  },
  {
    id: 'meets',
    name: t('notificationSettings.meets'),
    description: t('notificationSettings.meetsHint'),
    importance: AndroidImportance.DEFAULT,
  },
  {
    id: 'comments',
    name: t('notificationSettings.comments'),
    description: t('notificationSettings.commentsHint'),
    importance: AndroidImportance.DEFAULT,
  },
];

export async function setupPushChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Promise.all(
    PUSH_CHANNELS.map(({ id, ...channel }) =>
      Notifications.setNotificationChannelAsync(id, { ...channel, lightColor: Colors.dark.brand }),
    ),
  );
  await Notifications.deleteNotificationChannelAsync('default');
}

setupPushChannels().catch((err) => console.warn('setupPushChannels failed', err));

function platformName(): 'ios' | 'android' | 'web' {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return 'web';
}

async function devicePushToken(): Promise<string> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return data;
}

async function registerPushToken(userId: string): Promise<void> {
  const token = await devicePushToken();
  const { error } = await supabase
    .from('push_tokens')
    .upsert({ user_id: userId, token, platform: platformName() }, { onConflict: 'user_id,token' });
  if (error) throw error;
}

export async function syncPushTokenIfGranted(userId: string): Promise<void> {
  const current = await Notifications.getPermissionsAsync();
  if (current.status !== 'granted') return;
  try {
    await registerPushToken(userId);
  } catch (err) {
    console.warn('registerPushToken failed', err);
  }
}

export async function unregisterPushToken(): Promise<void> {
  if (ON_WEB) return;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.status !== 'granted') return;
    const token = await devicePushToken();
    const { error } = await supabase.from('push_tokens').delete().eq('token', token);
    if (error) throw error;
  } catch (err) {
    console.warn('unregisterPushToken failed', err);
  }
}

function navigateForNotificationData(data: Record<string, unknown> | undefined): void {
  if (!data) return;
  if (data.type === 'message' && typeof data.conversationId === 'string') {
    router.navigate('/chat');
    router.push(`/chat/${data.conversationId}`);
  } else if (data.type === 'friend_request' || data.type === 'friend_accepted') {
    router.push('/friends');
  } else if (
    (data.type === 'meetup_interest' || data.type === 'meetup_invite') &&
    typeof data.meetupId === 'string'
  ) {
    router.push(`/meetups/${data.meetupId}`);
  } else if (data.type === 'post_comment' && typeof data.postId === 'string') {
    router.push(`/post/${data.postId}`);
  }
}

let navigationReady = false;
let pendingResponse: Notifications.NotificationResponse | null = null;

function handleNotificationResponse(response: Notifications.NotificationResponse): void {
  Notifications.clearLastNotificationResponse();
  if (!navigationReady) {
    pendingResponse = response;
    return;
  }
  navigateForNotificationData(response.notification.request.content.data);
}

export function setupNotificationResponseListener(): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener(
    handleNotificationResponse,
  );
  return () => subscription.remove();
}

export function setNotificationNavigationReady(ready: boolean): void {
  navigationReady = ready;
  if (!ready || ON_WEB) return;
  const response = pendingResponse ?? Notifications.getLastNotificationResponse();
  pendingResponse = null;
  if (response) handleNotificationResponse(response);
}

type NotificationPromptReason = 'chat' | 'friend_request' | 'friend_accepted' | 'meetup';

const PROMPT_DELAY_MS = 700;

export async function maybeRequestNotificationPermission(
  userId: string,
  reason: NotificationPromptReason,
): Promise<void> {
  if (ON_WEB) return;
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted' || !current.canAskAgain) return;

  const alreadyPrompted = await AsyncStorage.getItem(PROMPT_SHOWN_KEY);
  if (alreadyPrompted) return;
  await AsyncStorage.setItem(PROMPT_SHOWN_KEY, '1');
  await new Promise((resolve) => setTimeout(resolve, PROMPT_DELAY_MS));

  const ok = await confirm({
    title: t(`notificationPrompt.${reason}.title`),
    message: t(`notificationPrompt.${reason}.message`),
    confirmLabel: t('common.turnOn'),
    cancelLabel: t('common.notNow'),
    icon: 'bell',
  });
  if (!ok) return;
  await requestPushPermission(userId);
}

export async function requestPushPermission(userId: string): Promise<void> {
  const result = await Notifications.requestPermissionsAsync();
  if (result.status !== 'granted') return;
  try {
    await registerPushToken(userId);
  } catch (err) {
    console.warn('registerPushToken failed', err);
  }
}
