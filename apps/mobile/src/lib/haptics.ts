import * as Haptics from 'expo-haptics';
import { ON_WEB } from '@/lib/platform';

type HapticMoment =
  | 'sharingOn'
  | 'ghostOn'
  | 'sent'
  | 'replyReady'
  | 'joined'
  | 'friendAccepted'
  | 'refreshCaught'
  | 'error';

type Feel =
  | { kind: 'impact'; style: Haptics.ImpactFeedbackStyle }
  | { kind: 'notification'; type: Haptics.NotificationFeedbackType };

export const hapticMap: Record<HapticMoment, Feel> = {
  sharingOn: { kind: 'notification', type: Haptics.NotificationFeedbackType.Success },
  ghostOn: { kind: 'impact', style: Haptics.ImpactFeedbackStyle.Medium },
  sent: { kind: 'impact', style: Haptics.ImpactFeedbackStyle.Light },
  replyReady: { kind: 'impact', style: Haptics.ImpactFeedbackStyle.Light },
  joined: { kind: 'notification', type: Haptics.NotificationFeedbackType.Success },
  friendAccepted: { kind: 'notification', type: Haptics.NotificationFeedbackType.Success },
  refreshCaught: { kind: 'impact', style: Haptics.ImpactFeedbackStyle.Light },
  error: { kind: 'notification', type: Haptics.NotificationFeedbackType.Error },
};

export function haptic(moment: HapticMoment) {
  if (ON_WEB) return;
  const feel = hapticMap[moment];
  const played =
    feel.kind === 'impact' ? Haptics.impactAsync(feel.style) : Haptics.notificationAsync(feel.type);
  played.catch(() => undefined);
}
