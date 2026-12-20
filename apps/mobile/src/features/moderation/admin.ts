import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { t } from '@/i18n';
import { PROFILE_CARD } from '@/lib/profile';
import { useUserId } from '@/hooks/use-user-id';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';
import type { ReportTargetType } from '@/store/report-sheet';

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

const NEW_MEMBERS_LIMIT = 20;
const NEW_MEMBERS_REFRESH_MS = 10_000;

export const TARGET_LABELS: Record<ReportTargetType, string> = {
  post: t('report.targets.post'),
  comment: t('report.targets.comment'),
  message: t('report.targets.message'),
  profile: t('report.targets.profile'),
  spot: t('report.targets.spot'),
  spot_photo: t('report.targets.spot_photo'),
  meetup: t('report.targets.meetup'),
  status: t('report.targets.status'),
  conversation: t('report.targets.conversation'),
};

export function canRemove(type: ReportTargetType): boolean {
  return type !== 'profile';
}

async function fetchIsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  if (error) throw error;
  return data === true;
}

async function fetchOpenReports(): Promise<AdminReport[]> {
  const { data, error } = await supabase.rpc('admin_open_reports');
  if (error) throw error;
  return (data ?? []) as AdminReport[];
}

async function fetchNewMembers(): Promise<NewMember[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select(`${PROFILE_CARD}, created_at`)
    .order('created_at', { ascending: false })
    .limit(NEW_MEMBERS_LIMIT);
  if (error) throw error;
  return (data ?? []) as NewMember[];
}

export function useIsAdmin() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.isAdmin(userId),
    queryFn: fetchIsAdmin,
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useOpenReports() {
  return useQuery({ queryKey: queryKeys.adminReports(), queryFn: fetchOpenReports });
}

export function useNewMembers() {
  return useQuery({
    queryKey: queryKeys.newMembers(),
    queryFn: fetchNewMembers,
    refetchInterval: NEW_MEMBERS_REFRESH_MS,
  });
}

export function useMarkHandled() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reportId: string) => {
      const { error } = await supabase.rpc('admin_mark_report_handled', {
        p_report_id: reportId,
      });
      if (error) throw error;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminReports() }),
  });
}

export function useRemoveReported() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reportId: string) => {
      const { data, error } = await supabase.rpc('admin_remove_reported_content', {
        p_report_id: reportId,
      });
      if (error) throw error;
      return data === true;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminReports() }),
  });
}
