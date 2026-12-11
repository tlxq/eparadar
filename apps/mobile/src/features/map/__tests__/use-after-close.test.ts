import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { renderHook } from '@testing-library/react-native';

import { MODAL_CLOSE_MS, useAfterClose } from '@/features/map/use-after-close';

describe('useAfterClose', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('runs the handler only after the delay', async () => {
    jest.useFakeTimers();
    const run = jest.fn();
    const { result } = await renderHook(() => useAfterClose());
    result.current(run);
    jest.advanceTimersByTime(MODAL_CLOSE_MS - 1);
    expect(run).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('drops a pending handler on unmount', async () => {
    jest.useFakeTimers();
    const run = jest.fn();
    const { result, unmount } = await renderHook(() => useAfterClose());
    result.current(run);
    await unmount();
    jest.advanceTimersByTime(MODAL_CLOSE_MS * 2);
    expect(run).not.toHaveBeenCalled();
  });
});
