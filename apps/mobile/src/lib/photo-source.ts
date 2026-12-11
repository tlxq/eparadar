import { t } from '@/i18n';
import type { SheetAction } from '@/components/action-sheet';
import type { ImageSource } from '@/lib/pick-image';

export const PhotoSource = {
  camera: { label: t('photo.camera'), icon: 'camera-outline' },
  library: { label: t('photo.library'), icon: 'image-outline' },
} as const;

export function photoSourceActions(
  onPick: (source: ImageSource) => void,
  busyLabel?: string,
): SheetAction[] {
  return (['camera', 'library'] as const).map((source, index) => ({
    ...PhotoSource[source],
    ...(busyLabel && index === 0 ? { label: busyLabel } : {}),
    disabled: !!busyLabel,
    onPress: () => onPick(source),
  }));
}

export function photoRemoveAction(onRemove: () => void): SheetAction {
  return {
    label: t('photo.remove'),
    icon: 'trash-outline',
    destructive: true,
    onPress: onRemove,
  };
}
