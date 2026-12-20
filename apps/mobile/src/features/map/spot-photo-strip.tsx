import { useState } from 'react';
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { DropdownButton } from '@/components/dropdown-menu';
import { Skeleton } from '@/components/skeleton';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { deleteSpotPhoto, fetchSpotPhotos } from '@/features/map/api';
import type { SpotPhoto } from '@/features/map/spots';
import { SpotPhotoViewer } from '@/features/map/spot-photo-viewer';
import {
  spotPhotoReportTarget,
  useModerationItems,
} from '@/features/moderation/use-moderation-items';
import { useTheme } from '@/hooks/use-theme';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { showToast, showUndoToast } from '@/store/toast';
import { SIGNED_URL_REFRESH_MS } from '@/lib/queryClient';

const THUMB_W = 132;
const THUMB_H = 99;

type SpotPhotoStripProps = {
  spotId: string;
  spotName: string;
  userId: string;
  spotCreatorId: string;
  onReport: (photo: SpotPhoto) => void;
};

export function SpotPhotoStrip({
  spotId,
  spotName,
  userId,
  spotCreatorId,
  onReport,
}: SpotPhotoStripProps) {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const moderationItems = useModerationItems();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const { data: photos, isLoading } = useQuery({
    queryKey: queryKeys.spotPhotos(spotId),
    queryFn: () => fetchSpotPhotos(spotId),
    refetchInterval: SIGNED_URL_REFRESH_MS,
  });

  function refresh() {
    queryClient.invalidateQueries({ queryKey: queryKeys.spotPhotos(spotId) });
    queryClient.invalidateQueries({ queryKey: queryKeys.spotPhotoCounts() });
  }

  function handleRemove(photo: SpotPhoto) {
    if ((photos?.length ?? 0) <= 1) setViewerIndex(null);
    queryClient.setQueryData<SpotPhoto[]>(queryKeys.spotPhotos(spotId), (current) =>
      current?.filter((item) => item.id !== photo.id),
    );
    showUndoToast({
      message: t('spotPhotos.removed'),
      onUndo: refresh,
      onCommit: async () => {
        try {
          await deleteSpotPhoto(photo);
        } catch (error) {
          showToast({ tone: 'error', message: getErrorMessage(error) });
        }
        refresh();
      },
    });
  }

  if (isLoading) {
    return (
      <View style={styles.row}>
        <Skeleton width={THUMB_W} height={THUMB_H} radius={Radius.md} />
        <Skeleton width={THUMB_W} height={THUMB_H} radius={Radius.md} />
      </View>
    );
  }

  if (!photos?.length) {
    return (
      <ThemedText type="caption" themeColor="textSecondary">
        {t('spotPhotos.empty')}
      </ThemedText>
    );
  }

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {photos.map((photo, index) => (
          <Tappable
            key={photo.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={t('spotPhotos.openLabel', { name: spotName })}
            onPress={() => setViewerIndex(index)}
            style={[styles.thumb, { backgroundColor: theme.backgroundElement }]}
          >
            {photo.url ? (
              <Image
                source={{ uri: photo.url }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            ) : null}
            {photo.author_id !== userId ? (
              <View style={styles.more}>
                <DropdownButton
                  size={28}
                  accessibilityLabel={t('spotPhotos.more')}
                  items={moderationItems({
                    report: spotPhotoReportTarget(photo),
                    onReport: () => onReport(photo),
                  })}
                />
              </View>
            ) : null}
          </Tappable>
        ))}
      </ScrollView>
      {viewerIndex !== null ? (
        <SpotPhotoViewer
          spotName={spotName}
          photos={photos}
          startIndex={viewerIndex}
          userId={userId}
          spotCreatorId={spotCreatorId}
          onClose={() => setViewerIndex(null)}
          onRemove={handleRemove}
          onReport={(photo) => {
            setViewerIndex(null);
            onReport(photo);
          }}
          onBlock={(photo) =>
            moderationItems({ report: spotPhotoReportTarget(photo), blockOnly: true })[0]?.onPress()
          }
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: Radius.md, overflow: 'hidden' },
  more: { position: 'absolute', top: Spacing.one, right: Spacing.one },
});
