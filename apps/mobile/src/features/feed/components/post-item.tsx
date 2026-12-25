import { t } from '@/i18n';
import { useState } from 'react';
import { Icon } from '@/components/icon';
import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { IconButton } from '@/components/icon-button';
import { ImageViewer } from '@/components/image-viewer';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { ReactionBar } from '@/features/feed/components/reaction-bar';
import { useTheme } from '@/hooks/use-theme';
import { type Post } from '@/features/feed/api';
import { formatPostAge } from '@/lib/time';
import { openCar, openPerson } from '@/store/person-sheet';
import { ON_WEB } from '@/lib/platform';
import { carName } from '@/features/cars/car-name';
import { IMAGE_FADE_MS } from '@/lib/app-env';

export function carLabel(car: Post['car']) {
  return car ? carName(car) : null;
}

function showOnMap(place: NonNullable<Post['place']>) {
  router.navigate({
    pathname: '/karta',
    params: { focusLat: String(place.lat), focusLng: String(place.lng) },
  });
}

export function PostItem({
  post,
  onMore,
  inDetail,
}: {
  post: Post;
  onMore?: () => void;
  inDetail?: boolean;
}) {
  const theme = useTheme();
  const [viewerOpen, setViewerOpen] = useState(false);
  const authorName = post.author?.display_name ?? t('words.unknownUser');
  const car = carLabel(post.car);
  const age = formatPostAge(post.created_at);

  return (
    <View style={[styles.post, { borderBottomColor: theme.separator }]}>
      <View style={styles.header}>
        <Tappable
          accessibilityLabel={t('detail.showPerson', { name: authorName })}
          disabled={!post.author}
          onPress={() => post.author && openPerson(post.author.id)}
          hitSlop={4}
        >
          <Avatar name={authorName} avatarPath={post.author?.avatar_url} size={40} />
        </Tappable>
        <View style={styles.headerText}>
          <Tappable
            accessible={false}
            importantForAccessibility="no"
            accessibilityLabel={undefined}
            disabled={!post.author}
            onPress={() => post.author && openPerson(post.author.id)}
          >
            <ThemedText type="headline" numberOfLines={1}>
              {authorName}
            </ThemedText>
          </Tappable>
          <View style={styles.meta}>
            {car ? (
              <>
                <Tappable
                  accessibilityLabel={t('postItem.showVehicle', { car })}
                  onPress={() => post.car && openCar(post.car.id)}
                  hitSlop={{ top: 16, bottom: 16, left: 8, right: 8 }}
                  style={styles.car}
                >
                  <Icon name="car-profile" size={16} color={theme.brandOnSurface} />
                  <ThemedText
                    type="caption"
                    numberOfLines={1}
                    style={[styles.carText, { color: theme.brandOnSurface }]}
                  >
                    {car}
                  </ThemedText>
                </Tappable>
                <ThemedText type="caption" themeColor="textSecondary">
                  ·
                </ThemedText>
              </>
            ) : null}
            <ThemedText type="caption" themeColor="textSecondary">
              {post.edited_at ? `${age} · ${t('postItem.edited')}` : age}
            </ThemedText>
          </View>
        </View>
        {onMore ? (
          <IconButton
            icon="dots-three"
            variant="plain"
            size={32}
            accessibilityLabel={t('postItem.more')}
            onPress={onMore}
          />
        ) : null}
      </View>
      {post.image_signed_url ? (
        <Tappable
          accessibilityRole="imagebutton"
          accessibilityLabel={t('postItem.photoLabel', { name: authorName })}
          onPress={() => setViewerOpen(true)}
        >
          <Image
            fadeDuration={IMAGE_FADE_MS}
            source={{ uri: post.image_signed_url }}
            style={[styles.image, { backgroundColor: theme.backgroundElement }]}
          />
        </Tappable>
      ) : post.image_url ? (
        <View style={[styles.image, { backgroundColor: theme.backgroundElement }]} />
      ) : null}
      {post.body ? (
        <ThemedText type={post.image_url ? 'small' : 'default'}>{post.body}</ThemedText>
      ) : null}
      {post.place && !ON_WEB ? (
        <Tappable
          accessibilityLabel={t('words.showOnMap')}
          onPress={() => showOnMap(post.place!)}
          hitSlop={{ top: 12, bottom: 12 }}
          style={[styles.place, { backgroundColor: theme.backgroundElement }]}
        >
          <Icon name="map-pin" size={16} color={theme.brandOnSurface} />
          <ThemedText type="caption">{t('words.showOnMap')}</ThemedText>
        </Tappable>
      ) : null}
      <ReactionBar
        post={post}
        onComment={inDetail ? undefined : () => router.push(`/post/${post.id}`)}
      />
      <ImageViewer
        uri={viewerOpen ? (post.image_signed_url ?? null) : null}
        label={t('postItem.photo', { name: authorName })}
        onClose={() => setViewerOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  post: {
    gap: Spacing.twoHalf,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  headerText: { flex: 1, gap: Spacing.half },
  meta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  car: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one, flexShrink: 1 },
  carText: { flexShrink: 1 },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: Radius.lg },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.one,
    paddingHorizontal: Spacing.twoHalf,
    paddingVertical: Spacing.one,
    borderRadius: Radius.pill,
  },
});
