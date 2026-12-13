import { t } from '@/i18n';
import { useBlockPerson } from '@/features/moderation/use-block-person';
import { openReport, type ReportTarget } from '@/store/report-sheet';

type ModerationItem = {
  label: string;
  icon: 'flag' | 'prohibit';
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

type ModerationOptions = {
  report: ReportTarget;
  reportLabel?: string;
  blockLabel?: string;
  disabled?: boolean;
  blockOnly?: boolean;
  onReport?: () => void;
  onBlocked?: () => void;
};

function reportItem(
  report: ReportTarget,
  label: string = t('common.report'),
  disabled?: boolean,
  onReport?: () => void,
): ModerationItem {
  return {
    label,
    icon: 'flag',
    disabled,
    onPress: onReport ?? (() => openReport(report)),
  };
}

export function messageReportTarget(message: {
  id: string;
  sender_id: string;
  sender?: { display_name: string } | null;
}): ReportTarget {
  return {
    type: 'message',
    id: message.id,
    userId: message.sender_id,
    name: message.sender?.display_name ?? t('postActions.thePerson'),
  };
}

export function commentReportTarget(comment: {
  id: string;
  author_id: string;
  author?: { display_name: string } | null;
}): ReportTarget {
  return {
    type: 'comment',
    id: comment.id,
    userId: comment.author_id,
    name: comment.author?.display_name ?? null,
  };
}

export function spotPhotoReportTarget(photo: {
  id: string;
  author_id: string;
  author?: { display_name: string } | null;
}): ReportTarget {
  return {
    type: 'spot_photo',
    id: photo.id,
    userId: photo.author_id,
    name: photo.author?.display_name ?? null,
  };
}

export function buildModerationItems(
  options: ModerationOptions,
  blockPerson: (userId: string, name: string | null) => Promise<boolean>,
): ModerationItem[] {
  const { report, disabled } = options;
  const items: ModerationItem[] = options.blockOnly
    ? []
    : [reportItem(report, options.reportLabel, disabled, options.onReport)];
  const blockUserId = report.userId;
  if (blockUserId) {
    items.push({
      label: options.blockLabel ?? t('common.block'),
      icon: 'prohibit',
      destructive: true,
      disabled,
      onPress: async () => {
        if (await blockPerson(blockUserId, report.name)) options.onBlocked?.();
      },
    });
  }
  return items;
}

export function useModerationItems() {
  const blockPerson = useBlockPerson();
  return (options: ModerationOptions) => buildModerationItems(options, blockPerson);
}
