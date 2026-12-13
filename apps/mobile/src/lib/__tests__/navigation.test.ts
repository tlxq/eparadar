import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { router } from 'expo-router';

import { dismissOr, goBackOr } from '@/lib/navigation';

jest.mock('expo-router', () => ({
  router: {
    canGoBack: jest.fn(),
    canDismiss: jest.fn(),
    back: jest.fn(),
    dismiss: jest.fn(),
    replace: jest.fn(),
  },
}));

const mockRouter = jest.mocked(router);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('goBackOr', () => {
  it('goes back when there is a screen to go back to', () => {
    mockRouter.canGoBack.mockReturnValue(true);
    goBackOr('/feed');
    expect(mockRouter.back).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('replaces with the fallback when there is nothing to go back to', () => {
    mockRouter.canGoBack.mockReturnValue(false);
    goBackOr('/feed');
    expect(mockRouter.replace).toHaveBeenCalledWith('/feed');
    expect(mockRouter.back).not.toHaveBeenCalled();
  });
});

describe('dismissOr', () => {
  it('dismisses when the screen can be dismissed', () => {
    mockRouter.canDismiss.mockReturnValue(true);
    dismissOr('/karta');
    expect(mockRouter.dismiss).toHaveBeenCalledTimes(1);
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it('replaces with the fallback when it cannot be dismissed', () => {
    mockRouter.canDismiss.mockReturnValue(false);
    dismissOr('/karta');
    expect(mockRouter.replace).toHaveBeenCalledWith('/karta');
    expect(mockRouter.dismiss).not.toHaveBeenCalled();
  });
});
