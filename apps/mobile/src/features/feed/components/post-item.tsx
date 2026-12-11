import { t } from '@/i18n';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { IconButton } from '@/components/icon-button';
import { ImageViewer } from '@/components/image-viewer';
import { ThemedText } from '@/components/themed-text';
import { Pressed, Radius, Spacing } from '@/constants/theme';
import { ReactionBar } from '@/features/feed/components/reaction-bar';
import { useTheme } from '@/hooks/use-theme';
import { type Post } from '@/features/feed/api';
import { formatPostAge } from '@/lib/time';
import { openCar, openPerson } from '@/store/person-sheet';

export function carLabel(car: Post['car']) {
  return car ? (car.nickname ?? `${car.make} ${car.model}`) : null;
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
  openable,
}: {
  post: Post;
  onMore?: () => void;
  openable?: boolean;
}) {
  const theme = useTheme();
  const [viewerOpen, setViewerOpen] = useState(false);
  const authorName = post.author?.display_name ?? t('words.unknownUser');
  const car = carLabel(post.car);
  const age = formatPostAge(post.created_at);

  return (
    <Pressable
      accessibilityRole={openable ? 'button' : undefined}
      accessibilityLabel={openable ? t('postItem.open', { name: authorName }) : undefined}
      disabled={!openable}
      onPress={() => router.push(`/post/${post.id}`)}
      style={[styles.post, { borderBottomColor: theme.separator }]}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('postItem.showPerson', { name: authorName })}
          disabled={!post.author}
          onPress={() => post.author && openPerson(post.author.id)}
          hitSlop={4}
          style={({ pressed }) => pressed && Pressed.content}
        >
          <Avatar name={authorName} avatarPath={post.author?.avatar_url} size={40} />
        </Pressable>
        <View style={styles.headerText}>
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            disabled={!post.author}
            onPress={() => post.author && openPerson(post.author.id)}
            style={({ pressed }) => pressed && Pressed.content}
          >
            <ThemedText type="headline" numberOfLines={1}>
              {authorName}
            </ThemedText>
          </Pressable>
          <View style={styles.meta}>
            {car ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('postItem.showVehicle', { car })}
                  onPress={() => post.car && openCar(post.car.id)}
                  hitSlop={{ top: 16, bottom: 16, left: 8, right: 8 }}
                  style={({ pressed }) => [styles.car, pressed && Pressed.content]}
                >
                  <Ionicons name="car-sport" size={13} color={theme.brandOnSurface} />
                  <ThemedText
                    type="caption"
                    numberOfLines={1}
                    style={[styles.carText, { color: theme.brandOnSurface }]}
                  >
                    {car}
                  </ThemedText>
                </Pressable>
                <ThemedText type="caption" themeColor="textSecondary">
                  ·
                </ThemedText>
              </>
            ) : null}
            <ThemedText type="caption" themeColor="textSecondary">
              {age}
            </ThemedText>
          </View>
        </View>
        {onMore ? (
          <IconButton
            icon="ellipsis-horizontal"
            variant="plain"
            size={32}
            accessibilityLabel={t('postItem.more')}
            onPress={onMore}
          />
        ) : null}
      </View>
      {post.image_signed_url ? (
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={t('postItem.photoLabel', { name: authorName })}
          onPress={() => setViewerOpen(true)}
        >
          <Image
            source={{ uri: post.image_signed_url }}
            style={[styles.image, { backgroundColor: theme.backgroundElement }]}
          />
        </Pressable>
      ) : null}
      {post.body ? (
        <ThemedText type={post.image_signed_url ? 'small' : 'default'}>{post.body}</ThemedText>
      ) : null}
      {post.place && Platform.OS !== 'web' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('postItem.showPlace')}
          onPress={() => showOnMap(post.place!)}
          hitSlop={{ top: 12, bottom: 12 }}
          style={({ pressed }) => [
            styles.place,
            { backgroundColor: theme.backgroundElement },
            pressed && Pressed.content,
          ]}
        >
          <Ionicons name="location" size={14} color={theme.brandOnSurface} />
          <ThemedText type="caption">{`${t('words.placedOnMap')} · ${t('postItem.show')}`}</ThemedText>
        </Pressable>
      ) : null}
      <ReactionBar post={post} />
      <ImageViewer
        uri={viewerOpen ? (post.image_signed_url ?? null) : null}
        label={t('postItem.photo', { name: authorName })}
        onClose={() => setViewerOpen(false)}
      />
    </Pressable>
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
