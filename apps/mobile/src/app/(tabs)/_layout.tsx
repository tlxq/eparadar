import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { Platform } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { webScreenLayout } from '@/components/app-only';
import { TabBar } from '@/components/tab-bar';
import { t } from '@/i18n';
import { useRealtimeTable } from '@/hooks/use-realtime-table';
import { isUnread } from '@/lib/chat-state';
import { queryKeys } from '@/lib/query-keys';
import { subscribeTyping } from '@/lib/typing';
import { useProfile } from '@/features/profile/hooks';
import { useMyBirthYear } from '@/features/profile/age';
import { useFriendRequests } from '@/features/friends/hooks';
import { useConversations } from '@/features/chat/hooks';
import { useUserId } from '@/hooks/use-user-id';

export const unstable_settings = { initialRouteName: Platform.OS === 'web' ? 'profile' : 'karta' };

const tabsScreenLayout = webScreenLayout('tabs');

export default function TabsLayout() {
  const userId = useUserId();
  const queryClient = useQueryClient();

  const { data: profile } = useProfile();
  const { data: birthYear, isSuccess: birthYearLoaded } = useMyBirthYear();

  const { data: pendingRequests } = useFriendRequests();
  const pendingCount = pendingRequests?.length ?? 0;

  const { data: conversations } = useConversations();
  const unreadChats = userId
    ? (conversations ?? []).filter((conversation) => isUnread(conversation, userId)).length
    : 0;

  const conversationIds = (conversations ?? []).map((conversation) => conversation.id).join(',');

  useEffect(() => {
    if (!conversationIds) return;
    const unsubscribers = conversationIds.split(',').map(subscribeTyping);
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [conversationIds]);

  function invalidateConversations() {
    queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
  }

  useRealtimeTable({
    channelName: `chat-list:messages:${userId}`,
    table: 'messages',
    event: '*',
    enabled: !!userId,
    onChange: invalidateConversations,
  });

  useRealtimeTable({
    channelName: `chat-list:members:${userId}`,
    table: 'conversation_members',
    event: '*',
    enabled: !!userId,
    onChange: invalidateConversations,
  });

  useRealtimeTable({
    channelName: `chat-list:conversations:${userId}`,
    table: 'conversations',
    event: 'UPDATE',
    enabled: !!userId,
    onChange: (payload) => {
      invalidateConversations();
      const id = (payload.new as { id?: string }).id;
      if (id) queryClient.invalidateQueries({ queryKey: queryKeys.conversation(id) });
    },
  });

  function invalidateFriendships() {
    queryClient.invalidateQueries({ queryKey: queryKeys.friends(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.friendRequests(userId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.outgoingRequests(userId) });
  }

  useRealtimeTable({
    channelName: `friendships:requester:${userId}`,
    table: 'friendships',
    filter: `requester_id=eq.${userId}`,
    enabled: !!userId,
    onChange: invalidateFriendships,
  });

  useRealtimeTable({
    channelName: `friendships:addressee:${userId}`,
    table: 'friendships',
    filter: `addressee_id=eq.${userId}`,
    enabled: !!userId,
    onChange: invalidateFriendships,
  });

  if (birthYearLoaded && birthYear === null) {
    return <Redirect href="/age" />;
  }

  if (profile && !profile.onboarded_at && Platform.OS !== 'web') {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      tabBar={(props) => (Platform.OS === 'web' ? null : <TabBar {...props} />)}
      screenLayout={tabsScreenLayout}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen
        name="feed"
        options={{
          title: t('tabs.feed'),
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'newspaper' : 'newspaper-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: t('tabs.chat'),
          tabBarBadge: unreadChats > 0 ? unreadChats : undefined,
          tabBarAccessibilityLabel:
            unreadChats > 0 ? t('tabs.chatBadge', { count: unreadChats }) : undefined,
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'chatbubble' : 'chatbubble-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="karta"
        options={{
          title: t('tabs.map'),
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'map' : 'map-outline'} size={size} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          title: t('words.friends'),
          tabBarBadge: pendingCount > 0 ? pendingCount : undefined,
          tabBarAccessibilityLabel:
            pendingCount > 0 ? t('tabs.friendsBadge', { count: pendingCount }) : undefined,
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'people' : 'people-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
    </Tabs>
  );
}
