import type { IconName } from '@eparadar/icons';
import { create } from 'zustand';

export type ConfirmRequest = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  icon?: IconName;
  resolve: (ok: boolean) => void;
};

type ConfirmState = {
  request: ConfirmRequest | null;
  open: (request: ConfirmRequest) => void;
  answer: (ok: boolean) => void;
};

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  request: null,
  open: (request) => {
    get().request?.resolve(false);
    set({ request });
  },
  answer: (ok) => {
    const current = get().request;
    set({ request: null });
    current?.resolve(ok);
  },
}));
