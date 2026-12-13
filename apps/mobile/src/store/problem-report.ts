import { create } from 'zustand';

export type ProblemReportDraft = {
  source: 'shake' | 'settings';
  screen: string;
  screenshotUri: string | null;
};

type ProblemReportState = {
  draft: ProblemReportDraft | null;
  close: () => void;
};

export const useProblemReportStore = create<ProblemReportState>((set) => ({
  draft: null,
  close: () => set({ draft: null }),
}));

export function openProblemReport(draft: ProblemReportDraft) {
  useProblemReportStore.setState({ draft });
}
