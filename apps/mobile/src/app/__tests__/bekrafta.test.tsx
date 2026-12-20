import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockVerify = jest.fn<(tokenHash: string, type: string) => Promise<void>>();
const mockParams: { token_hash?: string; type?: string } = {};
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  Redirect: () => null,
  router: { replace: (href: unknown) => mockReplace(href) },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/features/auth/api', () => {
  class ConfirmLinkError extends Error {
    reason: string;
    constructor(reason: string) {
      super(reason);
      this.reason = reason;
    }
  }
  return {
    ConfirmLinkError,
    verifyConfirmLink: (tokenHash: string, type: string) => mockVerify(tokenHash, type),
  };
});

import ConfirmLinkScreen from '@/app/bekrafta';
import { ConfirmLinkError } from '@/features/auth/api';

describe('bekrafta', () => {
  beforeEach(() => {
    mockVerify.mockReset();
    mockReplace.mockReset();
    mockParams.token_hash = 'abc';
    mockParams.type = 'email';
  });

  it('verifies the link once on open', async () => {
    mockVerify.mockReturnValue(new Promise(() => {}));
    const screen = await render(<ConfirmLinkScreen />);
    expect(screen.getByText('Bekräftar din e-post')).toBeTruthy();
    expect(mockVerify).toHaveBeenCalledTimes(1);
    expect(mockVerify).toHaveBeenCalledWith('abc', 'email');
  });

  it('sends a dead link to login, where an unconfirmed account gets a new code', async () => {
    mockVerify.mockRejectedValue(new ConfirmLinkError('dead'));
    const screen = await render(<ConfirmLinkScreen />);
    await waitFor(() => expect(screen.getByText(/har gått ut eller är redan använd/)).toBeTruthy());
    await fireEvent.press(screen.getByText('Logga in'));
    expect(mockReplace).toHaveBeenCalledWith('/(auth)/login');
  });

  it('lets a network failure be tried again', async () => {
    mockVerify.mockRejectedValueOnce(new ConfirmLinkError('failed'));
    mockVerify.mockReturnValue(new Promise(() => {}));
    const screen = await render(<ConfirmLinkScreen />);
    await fireEvent.press(await screen.findByText('Testa igen'));
    await waitFor(() => expect(mockVerify).toHaveBeenCalledTimes(2));
  });
});
