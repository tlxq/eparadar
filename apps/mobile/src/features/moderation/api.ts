import type { IconName } from '@eparadar/icons';
import { t } from '@/i18n';
import { PROFILE_CARD } from '@/lib/profile';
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

const NEW_MEMBERS_LIMIT = 20;

export type AdminReport = {
  id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  details: string | null;
  snapshot: string | null;
  created_at: string;
  reported_user_id: string | null;
  reported_username: string | null;
  reported_display_name: string | null;
};

export type NewMember = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
};

export async function fetchIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) throw error;
  return data === true;
}

export async function fetchOpenReports(): Promise<AdminReport[]> {
  const { data, error } = await supabase.rpc('admin_open_reports');
  if (error) throw error;
  return (data ?? []) as AdminReport[];
}

export async function fetchNewMembers(): Promise<NewMember[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(`${PROFILE_CARD}, created_at`)
    .order('created_at', { ascending: false })
    .limit(NEW_MEMBERS_LIMIT);
  if (error) throw error;
  return (data ?? []) as NewMember[];
}

export async function markReportHandled(reportId: string): Promise<void> {
  const { error } = await supabase.rpc('admin_mark_report_handled', { p_report_id: reportId });
  if (error) throw error;
}

export async function removeReportedContent(reportId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('admin_remove_reported_content', {
    p_report_id: reportId,
  });
  if (error) throw error;
  return data === true;
}
