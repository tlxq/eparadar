import { useChooseStore, type ChooseRequest } from '@/store/choose';

export function choose(options: Omit<ChooseRequest, 'resolve'>): Promise<number | null> {
  return new Promise((resolve) => {
    useChooseStore.getState().open({ ...options, resolve });
  });
}
