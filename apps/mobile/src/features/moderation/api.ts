import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

import { t } from '@/i18n';
import { supabase } from '@/lib/supabase';

export type ReportTargetType =
  'post' | 'message' | 'profile' | 'spot' | 'spot_photo' | 'meetup' | 'status' | 'conversation';

export type ReportReason =
  'hat' | 'sexuellt' | 'hot' | 'mobbning' | 'spam' | 'farligt' | 'under15' | 'annat';

export const REPORT_REASONS: {
  key: ReportReason;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
}[] = [
  { key: 'mobbning', label: t('report.reasons.mobbning'), icon: 'sad-outline' },
  { key: 'hat', label: t('report.reasons.hat'), icon: 'megaphone-outline' },
  { key: 'hot', label: t('report.reasons.hot'), icon: 'warning-outline' },
  { key: 'sexuellt', label: t('report.reasons.sexuellt'), icon: 'eye-off-outline' },
  { key: 'farligt', label: t('report.reasons.farligt'), icon: 'car-outline' },
  { key: 'spam', label: t('report.reasons.spam'), icon: 'mail-unread-outline' },
  { key: 'under15', label: t('report.reasons.under15'), icon: 'person-outline' },
  { key: 'annat', label: t('report.reasons.annat'), icon: 'ellipsis-horizontal-circle-outline' },
];

export async function reportContent(input: {
  type: ReportTargetType;
  id: string;
  reason: ReportReason;
  details?: string;
}): Promise<void> {
  const { error } = await supabase.rpc('report_content', {
    p_target_type: input.type,
    p_target_id: input.id,
    p_reason: input.reason,
    p_details: input.details,
  });
  if (error) throw error;
}
