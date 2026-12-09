import { t } from '@/i18n';
import { ActionSheet, type SheetAction } from '@/components/action-sheet';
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

type PhotoSourceSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  onPick: (source: ImageSource) => void;
  onRemove?: () => void;
};

export function PhotoSourceSheet({
  visible,
  title,
  onClose,
  onPick,
  onRemove,
}: PhotoSourceSheetProps) {
  const actions = photoSourceActions(onPick);
  if (onRemove) {
    actions.push({
      label: t('photo.remove'),
      icon: 'trash-outline',
      destructive: true,
      onPress: onRemove,
    });
  }
  return <ActionSheet visible={visible} title={title} onClose={onClose} actions={actions} />;
}
