import type { IconName } from '@eparadar/icons';
import { t } from '@/i18n';
import { supabase } from '@/lib/supabase';

export type ReportTargetType =
  | 'post'
  | 'comment'
  | 'message'
  | 'profile'
  | 'spot'
  | 'spot_photo'
  | 'meetup'
  | 'status'
  | 'conversation';

export type ReportReason =
  'hat' | 'sexuellt' | 'hot' | 'mobbning' | 'spam' | 'farligt' | 'under15' | 'annat';

export const REPORT_REASONS: {
  key: ReportReason;
  label: string;
  icon: IconName;
}[] = [
  { key: 'mobbning', label: t('report.reasons.mobbning'), icon: 'smiley-sad' },
  { key: 'hat', label: t('report.reasons.hat'), icon: 'megaphone' },
  { key: 'hot', label: t('report.reasons.hot'), icon: 'warning-circle' },
  { key: 'sexuellt', label: t('report.reasons.sexuellt'), icon: 'eye-slash' },
  { key: 'farligt', label: t('report.reasons.farligt'), icon: 'car' },
  { key: 'spam', label: t('report.reasons.spam'), icon: 'envelope-simple' },
  { key: 'under15', label: t('report.reasons.under15'), icon: 'user' },
  { key: 'annat', label: t('report.reasons.annat'), icon: 'dots-three-circle' },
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
