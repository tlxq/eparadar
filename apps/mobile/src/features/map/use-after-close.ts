import { useCallback, useEffect, useRef } from 'react';

export const MODAL_CLOSE_MS = 250;

export function useAfterClose(delay = MODAL_CLOSE_MS) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return useCallback(
    (run: () => void) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        run();
      }, delay);
    },
    [delay],
  );
}
