import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('@/features/problem-report/use-shake-to-report', () => ({ useShakeToReport: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: unknown }) => children,
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));

const mockReportProblem = jest.fn();
jest.mock('@/features/problem-report/api', () => ({
  reportProblem: (...args: unknown[]) => mockReportProblem(...args),
}));

const mockPickImage = jest.fn();
jest.mock('@/lib/pick-image', () => ({
  pickImage: (...args: unknown[]) => mockPickImage(...args),
}));

import { ProblemReportHost } from '@/features/problem-report/problem-report-sheet';
import { openProblemReport, useProblemReportStore } from '@/store/problem-report';
import { useToastStore } from '@/store/toast';

beforeEach(() => {
  jest.clearAllMocks();
  mockReportProblem.mockResolvedValue(undefined as never);
  useProblemReportStore.getState().close();
  useToastStore.setState({ toast: null });
});

describe('ProblemReportHost', () => {
  it('sends the text without the screenshot until the switch is on', async () => {
    openProblemReport({ source: 'shake', screen: 'chat/[id]', screenshotUri: 'file:///shot.jpg' });
    const screen = await render(<ProblemReportHost />);

    await fireEvent.changeText(screen.getByTestId('problem-message'), '  Chatten fryser  ');
    expect(screen.queryByLabelText('Bilden som skickas med')).toBeNull();
    await act(async () => {
      fireEvent.press(screen.getByText('Skicka'));
    });

    expect(mockReportProblem).toHaveBeenCalledWith({
      userId: 'user-1',
      message: 'Chatten fryser',
      screen: 'chat/[id]',
      screenshotUri: null,
    });
    expect(useProblemReportStore.getState().draft).toBeNull();
    expect(useToastStore.getState().toast?.message).toBe('Rapporten är skickad. Tack.');
    await screen.unmount();
  });

  it('previews the map screenshot with the friends warning and sends it', async () => {
    openProblemReport({ source: 'shake', screen: 'karta', screenshotUri: 'file:///map.jpg' });
    const screen = await render(<ProblemReportHost />);

    await act(async () => {
      fireEvent(screen.getByTestId('problem-picture'), 'valueChange', true);
    });
    expect(screen.getByLabelText('Bilden som skickas med')).toBeTruthy();
    expect(screen.getByText(/Bilden visar var dina kompisar är/)).toBeTruthy();

    await fireEvent.changeText(screen.getByTestId('problem-message'), 'Kartan laddar inte');
    await act(async () => {
      fireEvent.press(screen.getByText('Skicka'));
    });
    expect(mockReportProblem).toHaveBeenCalledWith(
      expect.objectContaining({ screenshotUri: 'file:///map.jpg' }),
    );
    await screen.unmount();
  });

  it('keeps the switch off when the gallery pick is cancelled', async () => {
    mockPickImage.mockResolvedValue(null as never);
    openProblemReport({ source: 'settings', screen: 'settings', screenshotUri: null });
    const screen = await render(<ProblemReportHost />);
    await act(async () => {
      fireEvent(screen.getByTestId('problem-picture'), 'valueChange', true);
    });
    expect(mockPickImage).toHaveBeenCalledWith({ source: 'library' });
    expect(screen.getByTestId('problem-picture').props.value).toBe(false);
    await screen.unmount();
  });

  it('stays open and says why when sending fails', async () => {
    mockReportProblem.mockRejectedValue({
      code: 'P0001',
      message: 'Du har skickat många rapporter. Försök igen senare.',
    } as never);
    openProblemReport({ source: 'settings', screen: 'settings', screenshotUri: null });
    const screen = await render(<ProblemReportHost />);

    await fireEvent.changeText(screen.getByTestId('problem-message'), 'Något gick fel');
    await act(async () => {
      fireEvent.press(screen.getByText('Skicka'));
    });
    expect(useProblemReportStore.getState().draft).not.toBeNull();
    expect(screen.getByText('Du har skickat många rapporter. Försök igen senare.')).toBeTruthy();
    expect(useToastStore.getState().toast).toBeNull();
    await screen.unmount();
  });
});
