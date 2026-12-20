import { create } from 'zustand';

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

export type ReportTarget = {
  type: ReportTargetType;
  id: string;
  userId: string | null;
  name: string | null;
  label?: string;
};

type ReportSheetState = {
  target: ReportTarget | null;
  close: () => void;
};

export const useReportSheetStore = create<ReportSheetState>((set) => ({
  target: null,
  close: () => set({ target: null }),
}));

export function openReport(target: ReportTarget) {
  useReportSheetStore.setState({ target });
}
