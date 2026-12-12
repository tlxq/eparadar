import { SvgXml } from 'react-native-svg';

import { ActionSheet } from '@/components/action-sheet';
import { t } from '@/i18n';
import { SPOT_ICONS } from '@/features/map/map-icons';
import { WARNING_TYPES, type WarningType } from '@/features/map/spots';

const ICON_SIZE = 28;

type WarningKindSheetProps = {
  visible: boolean;
  onClose: () => void;
  onPick: (type: WarningType) => void;
};

export function WarningKindSheet({ visible, onClose, onPick }: WarningKindSheetProps) {
  return (
    <ActionSheet
      visible={visible}
      title={t('map.warningKindTitle')}
      onClose={onClose}
      actions={WARNING_TYPES.map((item) => ({
        label: item.label,
        icon: () => <SvgXml xml={SPOT_ICONS[item.key]} width={ICON_SIZE} height={ICON_SIZE} />,
        onPress: () => onPick(item.key),
      }))}
    />
  );
}
