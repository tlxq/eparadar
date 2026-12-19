import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

jest.mock('expo-splash-screen', () => ({
  hideAsync: () => Promise.resolve(),
}));

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ router: { replace: (to: unknown) => mockReplace(to) } }));

const mockReportError = jest.fn();
jest.mock('@/lib/crash-reports', () => ({
  reportError: (error: Error) => mockReportError(error),
}));

import { ErrorFallback } from '@/components/error-fallback';

describe('ErrorFallback', () => {
  it('shows the error screen and lets the user retry', async () => {
    const error = new Error('boom');
    const retry = jest.fn(() => Promise.resolve());

    const screen = await render(<ErrorFallback error={error} retry={retry} />);

    expect(screen.getByText('Appen kraschade')).toBeTruthy();

    await fireEvent.press(screen.getByText('Testa igen'));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('offers a way out to the start page when trying again keeps failing', async () => {
    const retry = jest.fn(() => Promise.resolve());

    const screen = await render(<ErrorFallback error={new Error('boom')} retry={retry} />);
    await fireEvent.press(screen.getByText('Till startsidan'));

    expect(mockReplace).toHaveBeenCalledWith('/karta');
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('sends the error to the crash reports', async () => {
    const error = new Error('boom');

    await render(<ErrorFallback error={error} retry={() => Promise.resolve()} />);

    expect(mockReportError).toHaveBeenCalledWith(error);
  });
});
