import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ListRow } from '@/components/list-row';
import { ModalHeader } from '@/components/modal-header';
import { ScreenBackground } from '@/components/screen-background';
import { SectionLabel } from '@/components/section-label';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { HangRow } from '@/features/meetups/hang-row';
import { distanceMeters, formatDistance } from '@/features/map/spots';
import type {
  friendMarkers,
  meetupMarkers,
  postMarkers,
  spotMarkers,
} from '@/features/map/markers';
import { timeAgo } from '@/lib/time';

type LatLng = { lat: number; lng: number };

export type MapListLayers = {
  friends: ReturnType<typeof friendMarkers>;
  spots: ReturnType<typeof spotMarkers>;
  meetups: ReturnType<typeof meetupMarkers>;
  posts: ReturnType<typeof postMarkers>;
};

type MapListProps = {
  visible: boolean;
  layers: MapListLayers;
  position: LatLng | null;
  now: number;
  onClose: () => void;
  onOpenFriend: (id: string) => void;
  onOpenSpot: (id: string) => void;
  onOpenMeetup: (id: string) => void;
  onOpenPost: (id: string) => void;
};

function byDistance<T extends LatLng>(items: T[], position: LatLng | null): T[] {
  if (!position) return items;
  return [...items].sort((a, b) => distanceMeters(position, a) - distanceMeters(position, b));
}

function distanceText(item: LatLng, position: LatLng | null): string | null {
  if (!position) return null;
  return t('spotSheet.distance', { distance: formatDistance(distanceMeters(position, item)) });
}

function join(parts: (string | null | undefined | false)[]): string {
  return parts.filter(Boolean).join(' · ');
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <SectionLabel>{title}</SectionLabel>
      {children}
    </View>
  );
}

function Row({
  title,
  subtitle,
  onPress,
}: {
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <ListRow
      title={title}
      subtitle={subtitle || null}
      accessibilityLabel={join([title, subtitle])}
      onPress={onPress}
    />
  );
}

export function MapList({
  visible,
  layers,
  position,
  now,
  onClose,
  onOpenFriend,
  onOpenSpot,
  onOpenMeetup,
  onOpenPost,
}: MapListProps) {
  const friends = byDistance(
    layers.friends.filter((f) => !f.approximate),
    position,
  ).concat(layers.friends.filter((f) => f.approximate));
  const ragg = byDistance(
    layers.spots.filter((s) => s.kind === 'ragg'),
    position,
  );
  const warnings = byDistance(
    layers.spots.filter((s) => s.kind === 'varning'),
    position,
  );
  const empty =
    !friends.length &&
    !ragg.length &&
    !warnings.length &&
    !layers.meetups.length &&
    !layers.posts.length;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScreenBackground>
        <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
          <ModalHeader title={t('mapList.title')} leading="close" onClose={onClose} />
          {empty ? (
            <EmptyState
              icon="map-trifold"
              title={t('mapList.emptyTitle')}
              message={t('mapList.emptyMessage')}
              action={{ label: t('common.close'), onPress: onClose }}
            />
          ) : (
            <ScrollView contentContainerStyle={styles.content}>
              {friends.length ? (
                <Section title={t('words.friends')}>
                  {friends.map((f) => {
                    const status =
                      f.status && (f.statusExpiresAt === null || f.statusExpiresAt > now)
                        ? f.status
                        : null;
                    return (
                      <Row
                        key={f.id}
                        title={f.label}
                        subtitle={join([
                          status,
                          f.approximate ? t('mapList.approximate') : distanceText(f, position),
                          timeAgo(Math.max(0, now - f.updatedAt)),
                        ])}
                        onPress={() => onOpenFriend(f.id)}
                      />
                    );
                  })}
                </Section>
              ) : null}
              {ragg.length ? (
                <Section title={t('words.ragga')}>
                  {ragg.map((s) => (
                    <Row
                      key={s.id}
                      title={s.title}
                      subtitle={join([
                        s.hereNow > 0 && t('spotSheet.hereNow', { count: s.hereNow }),
                        distanceText(s, position),
                      ])}
                      onPress={() => onOpenSpot(s.id)}
                    />
                  ))}
                </Section>
              ) : null}
              {layers.meetups.length ? (
                <Section title={t('mapFilters.meets')}>
                  {layers.meetups.map((m) => (
                    <HangRow
                      key={m.id}
                      title={m.title}
                      icon={m.icon}
                      subtitle={join([
                        m.time,
                        m.hereNowCount > 0 && t('spotSheet.hereNow', { count: m.hereNowCount }),
                        distanceText(m, position),
                      ])}
                      onPress={() => onOpenMeetup(m.id)}
                    />
                  ))}
                </Section>
              ) : null}
              {warnings.length ? (
                <Section title={t('mapFilters.warnings')}>
                  {warnings.map((s) => (
                    <Row
                      key={s.id}
                      title={s.title}
                      subtitle={distanceText(s, position) ?? ''}
                      onPress={() => onOpenSpot(s.id)}
                    />
                  ))}
                </Section>
              ) : null}
              {layers.posts.length ? (
                <Section title={t('mapLabels.post')}>
                  {layers.posts.map((p) => (
                    <Row
                      key={p.id}
                      title={p.label}
                      subtitle={distanceText(p, position) ?? ''}
                      onPress={() => onOpenPost(p.id)}
                    />
                  ))}
                </Section>
              ) : null}
            </ScrollView>
          )}
        </SafeAreaView>
      </ScreenBackground>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingBottom: Spacing.five },
});
