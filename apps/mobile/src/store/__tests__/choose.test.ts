import { describe, expect, it, jest } from '@jest/globals';

import { useChooseStore, type ChooseRequest } from '@/store/choose';

function request(resolve: ChooseRequest['resolve']): ChooseRequest {
  return { title: 't', options: [{ label: 'a', icon: 'camera' }], resolve };
}

describe('choose store', () => {
  it('answers the request a pick belongs to, not a newer one', () => {
    const first = jest.fn();
    const second = jest.fn();
    const one = request(first);
    useChooseStore.getState().open(one);
    useChooseStore.getState().open(request(second));
    useChooseStore.getState().answer(0, one);
    expect(first).toHaveBeenCalledTimes(1);
    expect(first).toHaveBeenCalledWith(null);
    expect(second).not.toHaveBeenCalled();
    expect(useChooseStore.getState().request?.resolve).toBe(second);
  });

  it('still answers the current request', () => {
    const resolve = jest.fn();
    const current = request(resolve);
    useChooseStore.getState().open(current);
    useChooseStore.getState().answer(0, current);
    expect(resolve).toHaveBeenCalledWith(0);
  });
});
