import { useRef, type ReactNode, type RefObject } from 'react';
import { ScrollView, StyleSheet, View, type HostInstance } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { DropdownButton } from '@/components/dropdown-menu';
import { IconButton } from '@/components/icon-button';
import { ImageViewer, useImageViewer, type ViewerPhoto } from '@/components/image-viewer';
import { Photo } from '@/components/photo';
import { Skeleton } from '@/components/skeleton';
import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius, Spacing } from '@/constants/theme';
import { deleteSpotPhoto, fetchSpotPhotos } from '@/features/map/api';
import type { SpotPhoto } from '@/features/map/spots';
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
  const queryClient = useQueryClient();
  const moderationItems = useModerationItems();
  const viewer = useImageViewer();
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
    viewer.close();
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

  const viewable: ViewerPhoto[] = photos
    .filter((photo) => !!photo.url)
    .map((photo) => ({
      id: photo.id,
      url: photo.url!,
      cacheKey: photo.path,
      memoryOnly: true,
      label: t('spotPhotos.label', { name: spotName }),
    }));

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {photos.map((photo) => (
          <Thumb
            key={photo.id}
            photo={photo}
            spotName={spotName}
            onOpen={(from) =>
              viewer.show(
                viewable,
                viewable.findIndex((item) => item.id === photo.id),
                from,
                Radius.md,
              )
            }
            more={
              photo.author_id !== userId ? (
                <DropdownButton
                  size={28}
                  accessibilityLabel={t('spotPhotos.more')}
                  items={moderationItems({
                    report: spotPhotoReportTarget(photo),
                    onReport: () => onReport(photo),
                  })}
                />
              ) : null
            }
          />
        ))}
      </ScrollView>
      <ImageViewer
        state={viewer.state}
        onClose={viewer.close}
        actions={(item) => {
          const current = photos.find((photo) => photo.id === item.id);
          if (!current) return null;
          const canRemove = current.author_id === userId || spotCreatorId === userId;
          const canReport = current.author_id !== userId;
          return (
            <>
              {canReport ? (
                <IconButton
                  icon="flag"
                  accessibilityLabel={t('spotPhotos.reportPhoto')}
                  onPress={() => {
                    viewer.close();
                    onReport(current);
                  }}
                />
              ) : null}
              {canReport ? (
                <IconButton
                  icon="prohibit"
                  accessibilityLabel={t('spotPhotos.blockPerson', {
                    name: current.author?.display_name ?? t('postActions.thePerson'),
                  })}
                  onPress={() =>
                    moderationItems({
                      report: spotPhotoReportTarget(current),
                      blockOnly: true,
                      onBlocked: viewer.close,
                    })[0]?.onPress()
                  }
                />
              ) : null}
              {canRemove ? (
                <IconButton
                  icon="trash"
                  accessibilityLabel={t('spotPhotos.removePhoto')}
                  onPress={() => handleRemove(current)}
                />
              ) : null}
            </>
          );
        }}
      />
    </>
  );
}

function Thumb({
  photo,
  spotName,
  onOpen,
  more,
}: {
  photo: SpotPhoto;
  spotName: string;
  onOpen: (from: RefObject<HostInstance | null>) => void;
  more: ReactNode;
}) {
  const theme = useTheme();
  const ref = useRef<HostInstance>(null);
  return (
    <Tappable
      ref={ref}
      accessibilityRole="imagebutton"
      accessibilityLabel={t('spotPhotos.openLabel', { name: spotName })}
      onPress={() => photo.url && onOpen(ref)}
      style={[styles.thumb, { backgroundColor: theme.backgroundElement }]}
    >
      {photo.url ? (
        <Photo
          url={photo.url}
          cacheKey={photo.path}
          memoryOnly
          failure="compact"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {more ? <View style={styles.more}>{more}</View> : null}
    </Tappable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: Radius.md, overflow: 'hidden' },
  more: { position: 'absolute', top: Spacing.one, right: Spacing.one },
});
