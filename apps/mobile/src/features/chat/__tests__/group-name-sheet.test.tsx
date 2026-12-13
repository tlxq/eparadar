import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

const mockRename = jest.fn<(id: string, name: string) => Promise<void>>();

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: unknown }) => children,
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/features/chat/api', () => ({
  renameConversation: (id: string, name: string) => mockRename(id, name),
}));

import { GroupNameSheet } from '@/features/chat/components/group-name-sheet';

async function open() {
  const onClose = jest.fn();
  const onSaved = jest.fn();
  const screen = await render(
    <GroupNameSheet
      conversationId="g1"
      currentName="Kärrgänget"
      visible
      onClose={onClose}
      onSaved={onSaved}
    />,
  );
  return { screen, onClose, onSaved };
}

describe('GroupNameSheet', () => {
  beforeEach(() => {
    mockRename.mockReset().mockResolvedValue(undefined);
  });

  it('starts with the current name and does not save it unchanged', async () => {
    const { screen } = await open();
    expect(screen.getByDisplayValue('Kärrgänget')).toBeTruthy();
    await fireEvent.press(screen.getByText('Spara'));
    expect(mockRename).not.toHaveBeenCalled();
  });

  it('saves the new name, then refreshes and closes', async () => {
    const { screen, onClose, onSaved } = await open();
    await fireEvent.changeText(screen.getByLabelText('Gruppnamn'), 'Nya gänget');
    await fireEvent.press(screen.getByText('Spara'));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mockRename).toHaveBeenCalledWith('g1', 'Nya gänget');
    expect(onSaved).toHaveBeenCalled();
  });

  it('keeps the sheet open when saving fails', async () => {
    mockRename.mockRejectedValue(new Error('boom'));
    const { screen, onClose } = await open();
    await fireEvent.changeText(screen.getByLabelText('Gruppnamn'), 'Nya gänget');
    await fireEvent.press(screen.getByText('Spara'));
    await waitFor(() => expect(mockRename).toHaveBeenCalled());
    expect(onClose).not.toHaveBeenCalled();
  });
});
