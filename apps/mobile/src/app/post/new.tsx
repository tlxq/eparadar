import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/icon';
import * as Location from 'expo-location';
import { PICTURE_RUN } from '@/lib/app-env';
import { currentPosition } from '@/lib/current-position';
import { router, useLocalSearchParams } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { FormScreen } from '@/components/form-screen';
import { IconButton } from '@/components/icon-button';
import { SectionLabel } from '@/components/section-label';
import { CharacterCount } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createPost, dropPostOnMap, updatePostBody } from '@/features/feed/api';
import { usePost } from '@/features/feed/hooks';
import { getErrorMessage } from '@/lib/errors';
import { Photo } from '@/components/photo';
import { useSignedPhoto } from '@/hooks/use-signed-url';
import { uploadPostImage } from '@/lib/image-upload';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { useMyCars } from '@/features/profile/hooks';
import { useProfile } from '@/hooks/use-profile';
import { useUserId } from '@/hooks/use-user-id';
import { pickImage, type ImageSource } from '@/lib/pick-image';
import { PhotoSource } from '@/lib/photo-source';
import { Chip } from '@/components/chip';
import { haptic } from '@/lib/haptics';
import { confirmDestructive } from '@/lib/confirm';
import { Switch } from '@/components/switch';
import { ON_WEB } from '@/lib/platform';
import { carName } from '@/features/cars/car-name';

const MAX_LENGTH = 500;

export default function NewPostScreen() {
  const theme = useTheme();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const params = useLocalSearchParams<{ carId?: string; edit?: string }>();
  const editing = usePost(params.edit).data;
  const editedImage = useSignedPhoto('post-images', editing?.image_url);
  const isEdit = !!params.edit;
  const [carChoice, setCarChoice] = useState<string | null | undefined>(params.carId);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [place, setPlace] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const published = useRef(false);
  const filled = useRef(false);
  const [selection, setSelection] = useState<{ start: number; end: number }>();

  useEffect(() => {
    if (!editing || filled.current) return;
    filled.current = true;
    const text = editing.body ?? '';
    setBody(text);
    setSelection({ start: text.length, end: text.length });
  }, [editing]);

  const dirty = isEdit ? body.trim() !== (editing?.body ?? '') : !!body.trim() || !!imageUri;
  const hasPhoto = isEdit ? !!editing?.image_url : !!imageUri;

  usePreventRemove(dirty, ({ repeat }) => {
    if (published.current) {
      repeat();
      return;
    }
    confirmDestructive({
      title: t('composer.discardTitle'),
      message: t('composer.discardMessage'),
      confirmLabel: t('composer.discard'),
      cancelLabel: t('composer.keepWriting'),
    }).then((ok) => {
      if (ok) repeat();
    });
  });

  async function togglePlace(on: boolean) {
    if (!on) {
      setPlace(null);
      return;
    }
    setLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        showToast({
          tone: 'error',
          message: t('composer.locationDenied'),
        });
        return;
      }
      const position = await currentPosition();
      if (!position) {
        showToast({ tone: 'error', message: t('map.noPosition') });
        return;
      }
      setPlace({ lat: position.coords.latitude, lng: position.coords.longitude });
    } catch {
      showToast({ tone: 'error', message: t('map.noPosition') });
    } finally {
      setLocating(false);
    }
  }

  const { data: profile } = useProfile();

  const { data: cars } = useMyCars();
  const carId = carChoice === undefined ? (cars?.[0]?.id ?? null) : carChoice;

  async function handlePickImage(source: ImageSource) {
    const uri = await pickImage({ aspect: [4, 3], source });
    if (!uri) return;
    setImageUri(uri);
  }

  const mutation = useMutation({
    mutationFn: async () => {
      if (isEdit) {
        await updatePostBody(params.edit!, body.trim() || null);
        return false;
      }
      const imageUrl = imageUri ? await uploadPostImage(userId!, imageUri) : null;
      const postId = await createPost({ body: body.trim(), carId, imageUrl });
      if (!place) return false;
      try {
        await dropPostOnMap({ postId, authorId: userId!, ...place });
        return true;
      } catch {
        return null;
      }
    },
    onSuccess: (dropped) => {
      haptic('sent');
      published.current = true;
      queryClient.invalidateQueries({ queryKey: queryKeys.posts() });
      if (isEdit) {
        showToast({ tone: 'success', message: t('composer.edited') });
      } else if (dropped === null) {
        showToast({ tone: 'error', message: t('composer.placeFailed') });
      } else {
        showToast({
          tone: 'success',
          message: dropped ? t('composer.postedOnMap') : t('composer.posted'),
        });
      }
      router.back();
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const name = profile?.display_name ?? '';

  return (
    <FormScreen
      title={isEdit ? t('composer.editTitle') : t('words.newPost')}
      footer={
        <>
          {error ? <ThemedText type="error">{error}</ThemedText> : null}
          <View style={styles.footerRow}>
            {isEdit ? null : (
              <>
                <IconButton
                  icon={PhotoSource.camera.icon}
                  accessibilityLabel={PhotoSource.camera.label}
                  onPress={() => handlePickImage('camera')}
                />
                <IconButton
                  icon={PhotoSource.library.icon}
                  accessibilityLabel={t('composer.addPhoto')}
                  onPress={() => handlePickImage('library')}
                />
              </>
            )}
            <View style={styles.counter}>
              <CharacterCount length={body.length} max={MAX_LENGTH} />
            </View>
            <Button
              label={isEdit ? t('common.save') : t('words.publishPost')}
              size="sm"
              onPress={() => mutation.mutate()}
              loading={mutation.isPending}
              disabled={(!body.trim() && !hasPhoto) || locating || (isEdit && !dirty)}
            />
          </View>
        </>
      }
    >
      <View style={styles.composer}>
        <Avatar name={name || '?'} avatarPath={profile?.avatar_url} size={40} />
        <View style={styles.composerBody}>
          <ThemedText type="headline">{name}</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {t('composer.friendsOnly')}
          </ThemedText>
          <TextInput
            value={body}
            onChangeText={setBody}
            selection={selection}
            onSelectionChange={() => setSelection(undefined)}
            testID="post-body"
            placeholder={
              hasPhoto ? t('composer.captionPlaceholder') : t('composer.textPlaceholder')
            }
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('composer.textLabel')}
            multiline
            autoFocus
            caretHidden={PICTURE_RUN}
            maxLength={MAX_LENGTH}
            style={[styles.input, { color: theme.text }]}
          />
        </View>
      </View>

      {isEdit && editedImage.url ? (
        <Photo
          url={editedImage.url}
          cacheKey={editing?.image_url}
          style={styles.imagePreview}
          accessibilityLabel={t('composer.chosenPhoto')}
        />
      ) : null}

      {imageUri ? (
        <View>
          <Photo
            url={imageUri}
            style={styles.imagePreview}
            accessibilityLabel={t('composer.chosenPhoto')}
          />
          <View style={styles.removeImage}>
            <IconButton
              icon="x"
              size={32}
              accessibilityLabel={t('photo.remove')}
              onPress={() => setImageUri(null)}
            />
          </View>
        </View>
      ) : null}

      {ON_WEB || isEdit ? null : (
        <View style={[styles.drop, { borderColor: theme.separator }]}>
          <Icon
            name="map-pin"
            size={24}
            color={place ? theme.brandOnSurface : theme.textSecondary}
          />
          <View style={styles.dropText}>
            <ThemedText type="headline">{t('words.placeOnMap')}</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {place ? t('composer.placeOnHint') : t('composer.placeOffHint')}
            </ThemedText>
          </View>
          <Switch
            value={!!place}
            onValueChange={togglePlace}
            disabled={locating}
            accessibilityLabel={t('words.placePostOnMap')}
          />
        </View>
      )}

      {!isEdit && cars && cars.length > 0 ? (
        <View style={styles.carSection}>
          <SectionLabel>{t('composer.tagVehicle')}</SectionLabel>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {cars.map((car) => {
              const selected = carId === car.id;
              return (
                <Chip
                  key={car.id}
                  label={carName(car)}
                  selected={selected}
                  onPress={() => setCarChoice(selected ? null : car.id)}
                  leading={(isSelected, color) => (
                    <Icon name={isSelected ? 'check' : 'car-profile'} size={16} color={color} />
                  )}
                />
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  composer: { flexDirection: 'row', gap: Spacing.three },
  composerBody: { flex: 1, gap: Spacing.one },
  input: {
    minHeight: 72,
    ...Typography.lead,
    textAlignVertical: 'top',
    padding: 0,
  },
  imagePreview: { width: '100%', aspectRatio: 4 / 3, borderRadius: Radius.lg },
  removeImage: { position: 'absolute', top: Spacing.two, right: Spacing.two },
  carSection: { gap: Spacing.two },
  drop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dropText: { flex: 1, gap: Spacing.half },
  chips: { gap: Spacing.two },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  counter: { flex: 1, alignItems: 'flex-end' },
});
