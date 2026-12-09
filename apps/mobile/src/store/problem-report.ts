import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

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

type ShakeSettingState = {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
};

export const useShakeSetting = create<ShakeSettingState>()(
  persist(
    (set) => ({
      enabled: false,
      setEnabled: (enabled) => set({ enabled }),
    }),
    {
      name: 'shake-to-report',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ enabled: state.enabled }),
    },
  ),
);
