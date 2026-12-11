import { SvgXml } from 'react-native-svg';

import { ActionSheet } from '@/components/action-sheet';
import { t } from '@/i18n';
import { MEETUP_VIBES, type MeetupVibe } from '@/features/map/map-icons';

const ICON_SIZE = 28;

type MeetKindSheetProps = {
  visible: boolean;
  onClose: () => void;
  onPick: (vibe: MeetupVibe) => void;
};

export function MeetKindSheet({ visible, onClose, onPick }: MeetKindSheetProps) {
  return (
    <ActionSheet
      visible={visible}
      title={t('map.meetKindTitle')}
      onClose={onClose}
      actions={MEETUP_VIBES.map((item) => ({
        label: item.label,
        hint: item.hint,
        icon: () => <SvgXml xml={item.icon} width={ICON_SIZE} height={ICON_SIZE} />,
        onPress: () => onPick(item.key),
      }))}
    />
  );
}
