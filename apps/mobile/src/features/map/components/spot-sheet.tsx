import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQueryClient, useQuery } from '@tanstack/react-query';

import { ActionSheet, type SheetAction } from '@/components/action-sheet';
import { Icon } from '@/components/icon';

import { DetailSummary, type DetailRow } from '@/components/detail-summary';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { useShowWay } from '@/features/map/directions';
import { SpotPhotoStrip } from '@/features/map/spot-photo-strip';
import { fetchProfile } from '@/lib/profile';
import { useTheme } from '@/hooks/use-theme';
import { addSpotPhoto, deleteSpot } from '@/features/map/api';
import { distanceMeters, formatDistance, spotTitle, type Spot } from '@/features/map/spots';
import { useUserId } from '@/hooks/use-user-id';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { formatDisappearsAt } from '@/lib/time';
import { pickImage, type ImageSource } from '@/lib/pick-image';
import { photoSourceActions } from '@/lib/photo-source';
import { queryKeys } from '@/lib/query-keys';
import { showToast } from '@/store/toast';
import { openReport } from '@/store/report-sheet';
import {
  spotPhotoReportTarget,
  useModerationItems,
} from '@/features/moderation/use-moderation-items';
import { WarningVoteSection } from '@/features/map/warning-votes';

const REPORT_DELAY_MS = 250;

type SpotSheetProps = {
  spot: Spot | null;
  hereNow: number;
  myPosition: { lat: number; lng: number } | null;
  onClose: () => void;
};

export function SpotSheet({ spot, hereNow, myPosition, onClose }: SpotSheetProps) {
  const userId = useUserId();
  const theme = useTheme();
  const { data: creator } = useQuery({
    queryKey: queryKeys.profile(spot?.creator_id),
    queryFn: () => fetchProfile(spot!.creator_id),
    enabled: !!spot,
  });
  const queryClient = useQueryClient();
  const moderationItems = useModerationItems();
  const showWay = useShowWay();
  const [uploading, setUploading] = useState(false);

  async function handleAddPhoto(spot: Spot, source: ImageSource) {
    const spotId = spot.id;
    if (!userId) return;
    const uri = await pickImage({ aspect: [4, 3], quality: 0.7, source });
    if (!uri) return;
    setUploading(true);
    try {
      await addSpotPhoto(spotId, userId, uri);
      queryClient.invalidateQueries({ queryKey: queryKeys.spotPhotos(spotId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.spotPhotoCounts() });
      showToast({ tone: 'success', message: t('spotSheet.photoAdded', { name: spotTitle(spot) }) });
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(spot: Spot) {
    const name = spotTitle(spot);
    const ok = await confirmDestructive({
      title: t('spotSheet.removeTitle', { name }),
      message: t('spotSheet.removeMessage'),
      confirmLabel: t('common.delete'),
    });
    if (!ok) return;
    try {
      await deleteSpot(spot.id);
      queryClient.invalidateQueries({ queryKey: queryKeys.spots() });
      showToast({ message: t('spotSheet.removed', { name }) });
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    }
  }

  const actions: SheetAction[] = [];
  if (spot?.kind === 'ragg') {
    actions.push(
      ...photoSourceActions(
        (source) => handleAddPhoto(spot, source),
        uploading ? t('spotSheet.uploading') : undefined,
      ),
    );
  }
  if (spot) {
    actions.push({
      label: t('directions.button'),
      icon: 'navigation-arrow',
      hint: t('directions.hint'),
      onPress: () => showWay.toSpot(spot.id),
    });
  }
  if (spot && spot.creator_id === userId) {
    actions.push({
      label: t('spotSheet.remove'),
      icon: 'trash',
      destructive: true,
      onPress: () => handleDelete(spot),
    });
  } else if (spot) {
    actions.push(
      ...moderationItems({
        report: {
          type: 'spot',
          id: spot.id,
          userId: spot.creator_id,
          name: creator?.display_name ?? null,
          label: spotTitle(spot),
        },
        blockLabel: creator ? `${t('common.block')} ${creator.display_name}` : undefined,
        onBlocked: onClose,
      }),
    );
  }

  const rows: DetailRow[] = [];
  if (spot) {
    rows.push({ icon: 'clock', text: formatDisappearsAt(spot.expires_at) });
    if (spot.kind === 'ragg') {
      rows.push({
        icon: 'users',
        text: hereNow > 0 ? t('spotSheet.hereNow', { count: hereNow }) : t('spotSheet.nobodyHere'),
        tone: hereNow > 0 ? 'success' : 'default',
      });
    }
    if (myPosition) {
      rows.push({
        icon: 'navigation-arrow',
        text: t('spotSheet.distance', {
          distance: formatDistance(distanceMeters(spot, myPosition)),
        }),
      });
    }
    rows.push({ icon: 'eye', text: t('spotSheet.friendsOnly') });
  }

  return (
    <ActionSheet
      visible={!!spot}
      header={
        spot ? (
          <View style={styles.header}>
            <DetailSummary
              title={spotTitle(spot)}
              kindLabel={spot.kind === 'ragg' ? t('words.ragga') : t('words.warning')}
              kindIcon={
                <Icon
                  name={spot.kind === 'ragg' ? 'sparkle' : 'warning-circle'}
                  size={16}
                  color={theme.text}
                />
              }
              creator={
                creator
                  ? { id: creator.id, name: creator.display_name, avatarPath: creator.avatar_url }
                  : null
              }
              isMine={spot.creator_id === userId}
              rows={rows}
            />
            {spot.kind === 'ragg' && userId ? (
              <SpotPhotoStrip
                spotId={spot.id}
                spotName={spotTitle(spot)}
                userId={userId}
                spotCreatorId={spot.creator_id}
                onReport={(photo) => {
                  onClose();
                  setTimeout(() => openReport(spotPhotoReportTarget(photo)), REPORT_DELAY_MS);
                }}
              />
            ) : null}
            {spot.kind === 'varning' && userId ? <WarningVoteSection spotId={spot.id} /> : null}
          </View>
        ) : null
      }
      onClose={onClose}
      actions={actions}
    />
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two, gap: Spacing.three },
});
