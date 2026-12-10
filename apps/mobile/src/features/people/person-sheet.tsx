import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Spacing } from '@/constants/theme';
import {
  useAcceptFriendRequest,
  useDeclineFriendRequest,
  useFriendRequests,
  useOutgoingRequests,
  useSendFriendRequest,
} from '@/features/friends/hooks';
import { useStartChat } from '@/features/chat/use-start-chat';
import { carColorHex } from '@/features/map/car-colors';
import { useFriendLocations } from '@/features/map/hooks';
import { useIsFriend, usePersonCars, usePersonProfile } from '@/features/profile/hooks';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { type Car } from '@/features/cars/api';
import { type FriendLocation } from '@/features/map/api';
import { openCar, openProfile, usePersonSheetStore } from '@/store/person-sheet';
import { openReport } from '@/store/report-sheet';
import { useModerationItems } from '@/features/moderation/use-moderation-items';
import { t } from '@/i18n';

export function PersonSheetHost() {
  const userId = usePersonSheetStore((state) => state.userId);
  const fromMap = usePersonSheetStore((state) => state.fromMap);
  const close = usePersonSheetStore((state) => state.close);
  if (!userId) return null;
  return <PersonSheet key={userId} personId={userId} onClose={close} hideShowOnMap={fromMap} />;
}

function PersonSheet({
  personId,
  onClose,
  hideShowOnMap,
}: {
  personId: string;
  onClose: () => void;
  hideShowOnMap?: boolean;
}) {
  const theme = useTheme();
  const myUserId = useUserId();
  const { startChat: openChat, busy } = useStartChat();
  const moderationItems = useModerationItems();
  const sendRequest = useSendFriendRequest();

  const { data: profile } = usePersonProfile(personId);
  const { data: outgoing } = useOutgoingRequests();
  const { data: incoming } = useFriendRequests();
  const accept = useAcceptFriendRequest();
  const decline = useDeclineFriendRequest();
  const { data: locations } = useFriendLocations();

  const { isFriend } = useIsFriend(personId);
  const { data: cars } = usePersonCars(personId, isFriend);
  const incomingRequest = incoming?.find((r) => r.requester_id === personId);
  const requested = !!outgoing?.some((r) => r.addressee_id === personId);
  const location = locations?.find((l) => l.user_id === personId) ?? null;
  const name = profile?.display_name ?? '';

  function requestFriend() {
    sendRequest.mutate({ userId: personId, name });
  }

  const status = location ? activeStatus(location) : null;
  const moderation: SheetAction[] = [
    ...(status && personId !== myUserId
      ? [
          {
            label: t('personSheet.reportStatus'),
            icon: 'chatbox-ellipses-outline' as const,
            hint: `”${status}”`,
            onPress: () => openReport({ type: 'status', id: personId, userId: personId, name }),
          },
        ]
      : []),
    ...moderationItems({
      report: { type: 'profile', id: personId, userId: personId, name },
      disabled: !profile,
    }),
  ];

  const respond = (action: (input: { requestId: string; name: string }) => void) => {
    if (!incomingRequest) return;
    action({ requestId: incomingRequest.id, name });
    onClose();
  };
  const onWeb = Platform.OS === 'web';
  const primary: SheetAction[] = isFriend
    ? onWeb
      ? []
      : [
          {
            label: t('words.chat'),
            icon: 'chatbubble-outline',
            disabled: busy,
            onPress: () => openChat(personId),
          },
          ...(hideShowOnMap
            ? []
            : [
                {
                  label: t('words.showOnMap'),
                  icon: 'map-outline' as const,
                  disabled: !location,
                  hint: location ? undefined : t('personSheet.notSharing'),
                  onPress: () =>
                    router.navigate({ pathname: '/karta', params: { focus: personId } }),
                },
              ]),
        ]
    : incomingRequest
      ? [
          {
            label: t('words.accept'),
            icon: 'checkmark-outline' as const,
            disabled: !profile || accept.isPending,
            onPress: () => respond((input) => accept.mutate(input)),
          },
          {
            label: t('words.decline'),
            icon: 'close-outline' as const,
            disabled: !profile,
            onPress: () => respond(decline),
          },
        ]
      : [
          {
            label: requested ? t('words.requestSent') : t('words.addFriend'),
            icon: 'person-add-outline',
            disabled: requested || !profile,
            onPress: requestFriend,
          },
        ];
  const actions: SheetAction[] = [
    {
      label: t('personSheet.showProfile'),
      icon: 'person-circle-outline',
      disabled: !profile,
      onPress: () => openProfile(personId),
    },
    ...primary,
    ...moderation,
  ];

  return (
    <ActionSheet
      visible
      onClose={onClose}
      header={
        <View style={styles.header}>
          <View style={styles.identity}>
            {profile ? (
              <Avatar name={name} avatarPath={profile.avatar_url} size={64} />
            ) : (
              <Skeleton width={64} height={64} radius={32} />
            )}
            <View style={styles.identityText}>
              {profile ? (
                <>
                  <ThemedText type="subtitle" numberOfLines={1}>
                    {name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    @{profile.username}
                  </ThemedText>
                </>
              ) : (
                <>
                  <Skeleton width={140} height={22} />
                  <Skeleton width={90} />
                </>
              )}
              {location ? (
                <ThemedText type="caption" style={{ color: theme.brandOnSurface }}>
                  {mapLine(location)}
                </ThemedText>
              ) : null}
            </View>
          </View>
          {isFriend && profile?.bio ? (
            <ThemedText type="small" numberOfLines={3}>
              {profile.bio}
            </ThemedText>
          ) : null}
          {cars && cars.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.cars}
            >
              {cars.map((car) => (
                <CarTag key={car.id} car={car} onPress={() => openCar(car.id)} onClose={onClose} />
              ))}
            </ScrollView>
          ) : null}
        </View>
      }
      actions={actions}
    />
  );
}

function CarTag({ car, onPress, onClose }: { car: Car; onPress: () => void; onClose: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('detail.showPerson', {
        name: car.nickname ?? `${car.make} ${car.model}`,
      })}
      onPress={() => {
        onClose();
        onPress();
      }}
      style={({ pressed }) => [
        styles.car,
        { backgroundColor: theme.background },
        pressed && Pressed.content,
      ]}
    >
      <View style={[styles.carDot, { backgroundColor: carColorHex(car.color) }]} />
      <ThemedText type="caption" numberOfLines={1}>
        {car.nickname ?? `${car.make} ${car.model}`}
      </ThemedText>
    </Pressable>
  );
}

function activeStatus(location: FriendLocation) {
  const active =
    location.status_text &&
    (!location.status_expires_at || new Date(location.status_expires_at).getTime() > Date.now());
  return active ? location.status_text : null;
}

function mapLine(location: FriendLocation) {
  const status = activeStatus(location);
  const base = location.moving ? t('personSheet.driving') : t('personSheet.onMap');
  return status ? `${base} · ${status}` : base;
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.three, gap: Spacing.three },
  identity: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  identityText: { flex: 1, gap: Spacing.half },
  cars: { gap: Spacing.two },
  car: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
  carDot: { width: 10, height: 10, borderRadius: Radius.pill },
});
