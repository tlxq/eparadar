import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { router, useLocalSearchParams } from 'expo-router';

import { Avatar } from '@/components/avatar';
import { Icon } from '@/components/icon';
import { DetailSummary, type DetailRow } from '@/components/detail-summary';
import { ListRow } from '@/components/list-row';
import { SectionLabel } from '@/components/section-label';
import { Button } from '@/components/button';
import { DropdownButton, type MenuItem } from '@/components/dropdown-menu';
import { ErrorState } from '@/components/error-state';
import { ModalHeader } from '@/components/modal-header';
import { useHeaderReveal } from '@/hooks/use-header-reveal';
import { useModerationItems } from '@/features/moderation/use-moderation-items';
import { ScreenBackground } from '@/components/screen-background';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { distanceMeters, formatDistance } from '@/features/map/spots';
import { useLastKnownPosition } from '@/features/map/use-last-known-position';
import { meetupVibe } from '@/features/map/map-icons';
import {
  useAutoCheckIn,
  useDeleteMeetup,
  useMeetupDetail,
  useToggleInterest,
} from '@/features/meetups/hooks';
import { directionsUrl } from '@/features/meetups/directions';
import { InviteCard } from '@/features/meetups/invite-card';
import { InviteMeetupSheet } from '@/features/meetups/invite-meetup-sheet';
import { ShareMeetupSheet } from '@/features/meetups/share-meetup-sheet';
import { formatMeetupTime, meetupPhase } from '@/features/meetups/time';
import { openProfile } from '@/store/person-sheet';
import { useTheme } from '@/hooks/use-theme';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { showToast } from '@/store/toast';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';

const ON_WEB = Platform.OS === 'web';
const TITLE_REVEAL_Y = 80;

type Person = { id: string; display_name: string; avatar_url: string | null };

function PeopleSection({
  label,
  people,
  subtitle,
  emptyText,
}: {
  label: string;
  people: Person[];
  subtitle?: string;
  emptyText?: string;
}) {
  return (
    <View style={styles.section}>
      <SectionLabel>{label}</SectionLabel>
      {people.length === 0 ? (
        <ThemedText themeColor="textSecondary">{emptyText}</ThemedText>
      ) : (
        <View style={styles.rowsBleed}>
          {people.map((person) => (
            <ListRow
              key={person.id}
              title={person.display_name}
              subtitle={subtitle}
              leading={
                <Avatar name={person.display_name} avatarPath={person.avatar_url} size={40} />
              }
              accessibilityLabel={t('detail.showPerson', { name: person.display_name })}
              onPress={() => openProfile(person.id)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

export default function MeetupDetailScreen() {
  const theme = useTheme();
  const reveal = useHeaderReveal(TITLE_REVEAL_Y);
  const { id, invite } = useLocalSearchParams<{ id: string; invite?: string }>();
  const userId = useUserId();

  const { data: meetup, isLoading, isError, refetch } = useMeetupDetail(id, userId);
  const toggleInterest = useToggleInterest(id, userId);
  const deleteMeetup = useDeleteMeetup();
  const moderationItems = useModerationItems();
  const [shareOpen, setShareOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [justCreated, setJustCreated] = useState(false);
  const autoInviteDone = useRef(false);
  useAutoCheckIn(id);
  const myPosition = useLastKnownPosition();

  const openInviteNow = invite === '1' && !!meetup && meetup.creator_id === userId && !ON_WEB;
  useEffect(() => {
    if (openInviteNow && !autoInviteDone.current) {
      autoInviteDone.current = true;
      setJustCreated(true);
      setInviteOpen(true);
    }
  }, [openInviteNow]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/meetups'));

  async function handleDelete() {
    if (!id) return;
    const ok = await confirmDestructive({
      title: t('meetup.deleteTitle'),
      message: t('meetup.deleteMessage'),
      confirmLabel: t('common.delete'),
    });
    if (!ok) return;
    try {
      await deleteMeetup.mutateAsync(id);
      showToast({ message: t('meetup.deleted') });
      if (router.canDismiss()) router.dismiss();
      else router.replace(ON_WEB ? '/meetups' : '/karta');
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    }
  }

  async function openDirections() {
    if (!meetup) return;
    try {
      await Linking.openURL(directionsUrl(meetup.lat, meetup.lng, meetup.title));
    } catch {
      showToast({ tone: 'error', message: t('meetup.directionsError') });
    }
  }

  if (isError) {
    return (
      <ScreenBackground style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ModalHeader title="" leading="close" onClose={close} />
          <View style={styles.center}>
            <ErrorState message={t('meetup.loadError')} onRetry={refetch} />
          </View>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  if (isLoading || !meetup) {
    return (
      <ScreenBackground style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <ModalHeader title="" leading="close" onClose={close} />
          <View style={styles.content}>
            <Skeleton width="70%" height={32} />
            <Skeleton width="45%" />
            <Skeleton width="35%" />
            <Skeleton height={48} radius={Radius.pill} style={styles.skeletonButton} />
          </View>
        </SafeAreaView>
      </ScreenBackground>
    );
  }

  const iAmHereNow = meetup.hereNow.some((p) => p.id === userId);
  const isMine = meetup.creator_id === userId;
  const over = meetupPhase(meetup.starts_at) === 'over';
  const rows: DetailRow[] = [{ icon: 'calendar-blank', text: formatMeetupTime(meetup.starts_at) }];
  if (myPosition) {
    rows.push({
      icon: 'navigation-arrow',
      text: t('meetup.fromYou', { distance: formatDistance(distanceMeters(meetup, myPosition)) }),
    });
  }
  const menuItems: MenuItem[] = isMine
    ? [
        ...(ON_WEB
          ? []
          : [
              {
                label: t('meetup.edit'),
                icon: 'pencil-simple' as const,
                onPress: () =>
                  router.push({ pathname: '/meetups/edit', params: { id: meetup.id } }),
              },
            ]),
        {
          label: t('meetup.delete'),
          icon: 'trash',
          destructive: true,
          disabled: deleteMeetup.isPending,
          onPress: handleDelete,
        },
      ]
    : moderationItems({
        report: {
          type: 'meetup',
          id: meetup.id,
          userId: meetup.creator_id,
          name: meetup.creator?.display_name ?? t('meetup.creator'),
        },
        reportLabel: t('meetup.report'),
        blockLabel: `${t('common.block')} ${meetup.creator?.display_name ?? t('meetup.creator')}`,
        onBlocked: () =>
          router.canDismiss() ? router.dismiss() : router.replace(ON_WEB ? '/meetups' : '/karta'),
      });

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ModalHeader
          title={meetup.title}
          leading="close"
          onClose={close}
          titleVisible={reveal.revealed}
          trailing={<DropdownButton items={menuItems} accessibilityLabel={t('meetup.more')} />}
        />

        <ScrollView
          onScroll={reveal.onScroll}
          scrollEventThrottle={reveal.scrollEventThrottle}
          contentContainerStyle={styles.content}
        >
          {meetup.here_now_count > 0 && !ON_WEB && (
            <View style={[styles.liveBanner, { backgroundColor: theme.backgroundElement }]}>
              <View style={[styles.liveDot, { backgroundColor: theme.success }]} />
              <ThemedText type="smallBold" themeColor="success">
                {iAmHereNow
                  ? t('meetup.youAreHere')
                  : t('meetup.hereNowCount', { n: meetup.here_now_count })}
              </ThemedText>
            </View>
          )}

          <DetailSummary
            title={meetup.title}
            kindLabel={meetupVibe(meetup.vibe).label}
            kindIcon={<SvgXml xml={meetupVibe(meetup.vibe).icon} width={20} height={20} />}
            creator={
              meetup.creator
                ? {
                    id: meetup.creator.id,
                    name: meetup.creator.display_name,
                    avatarPath: meetup.creator.avatar_url,
                  }
                : null
            }
            isMine={isMine}
            rows={rows}
            description={meetup.description}
          />

          {over ? null : (
            <View style={styles.rowsBleed}>
              <ListRow
                title={t('meetup.directions')}
                leading={<Icon name="navigation-arrow" size={24} color={theme.text} />}
                accessibilityLabel={t('meetup.directions')}
                onPress={openDirections}
              />
            </View>
          )}

          {!isMine && !over && meetup.myInvite === 'invited' && !meetup.isInterested ? (
            <InviteCard
              meetupId={meetup.id}
              creatorId={meetup.creator_id}
              creatorName={meetup.creator?.display_name ?? t('meetup.creator')}
              myUserId={userId}
              onBlocked={() =>
                router.canDismiss()
                  ? router.dismiss()
                  : router.replace(ON_WEB ? '/meetups' : '/karta')
              }
            />
          ) : null}

          <View style={styles.actions}>
            {isMine && !over && !ON_WEB ? (
              <Button
                label={t('meetupInvite.button')}
                icon="user-plus"
                onPress={() => setInviteOpen(true)}
              />
            ) : null}
            {!isMine && over ? (
              <ThemedText type="smallBold" themeColor="textSecondary">
                {t('meetup.wasThere')}
              </ThemedText>
            ) : null}
            {!isMine && !over ? (
              <Button
                label={
                  meetup.isInterested ? t('meetup.youAreInterested') : t('meetup.imInterested')
                }
                icon={meetup.isInterested ? 'check-circle' : 'plus-circle'}
                iconFilled={meetup.isInterested}
                variant={meetup.isInterested ? 'secondary' : 'primary'}
                onPress={() => toggleInterest.mutate(!meetup.isInterested)}
                disabled={toggleInterest.isPending}
              />
            ) : null}
            {ON_WEB ? null : (
              <View style={styles.actionRow}>
                <View style={styles.action}>
                  <Button
                    label={t('words.showOnMap')}
                    icon="map-trifold"
                    variant="secondary"
                    onPress={() =>
                      router.navigate({ pathname: '/karta', params: { meetup: meetup.id } })
                    }
                  />
                </View>
                <View style={styles.action}>
                  <Button
                    label={t('meetup.share')}
                    icon="paper-plane-tilt"
                    variant="secondary"
                    onPress={() => setShareOpen(true)}
                  />
                </View>
              </View>
            )}
          </View>

          {meetup.hereNow.length > 0 && !ON_WEB ? (
            <PeopleSection label={t('meetup.hereNow')} people={meetup.hereNow} />
          ) : null}

          <PeopleSection
            label={t('meetup.interested', { n: meetup.interest_count })}
            people={meetup.interested}
            emptyText={isMine ? t('meetup.noInterestMine') : t('meetup.noInterest')}
          />
        </ScrollView>
      </SafeAreaView>
      {inviteOpen && !ON_WEB ? (
        <InviteMeetupSheet
          meetupId={meetup.id}
          invitedIds={meetup.invitedIds}
          justCreated={justCreated}
          onClose={() => {
            setInviteOpen(false);
            setJustCreated(false);
          }}
        />
      ) : null}
      {shareOpen && !ON_WEB ? (
        <ShareMeetupSheet meetup={meetup} onClose={() => setShareOpen(false)} />
      ) : null}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
  safeArea: { flex: 1 },
  skeletonButton: { marginTop: Spacing.four },
  content: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.five, gap: Spacing.three },
  liveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.pill,
  },
  liveDot: { width: Spacing.two, height: Spacing.two, borderRadius: Radius.pill },
  actions: { gap: Spacing.two },
  actionRow: { flexDirection: 'row', gap: Spacing.two },
  action: { flex: 1 },
  section: { gap: Spacing.one },
  rowsBleed: { marginHorizontal: -Spacing.three },
});
