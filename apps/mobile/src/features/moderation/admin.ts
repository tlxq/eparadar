import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { t } from '@/i18n';
import { useUserId } from '@/hooks/use-user-id';
import { queryKeys } from '@/lib/query-keys';
import type { ReportTargetType } from '@/store/report-sheet';

import {
  fetchIsAdmin,
  fetchNewMembers,
  fetchOpenReports,
  markReportHandled,
  removeReportedContent,
} from './api';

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
    mutationFn: markReportHandled,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminReports() }),
  });
}

export function useRemoveReported() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: removeReportedContent,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.adminReports() }),
  });
}
