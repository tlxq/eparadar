import { create } from 'zustand';

import type { SheetAction } from '@/components/action-sheet';

export type ChooseOption = Pick<SheetAction, 'label' | 'icon' | 'hint'>;

export type ChooseRequest = {
  title: string;
  options: ChooseOption[];
  resolve: (index: number | null) => void;
};

type ChooseState = {
  request: ChooseRequest | null;
  visible: boolean;
  open: (request: ChooseRequest) => void;
  hide: () => void;
  answer: (index: number | null, to?: ChooseRequest) => void;
};

const settled = () => undefined;

export const useChooseStore = create<ChooseState>((set, get) => ({
  request: null,
  visible: false,
  open: (request) => {
    get().request?.resolve(null);
    set({ request, visible: true });
  },
  hide: () => set({ visible: false }),
  answer: (index, to) => {
    const current = get().request;
    if (!current || (to && to !== current)) return;
    set({ request: { ...current, resolve: settled }, visible: false });
    current.resolve(index);
  },
}));
