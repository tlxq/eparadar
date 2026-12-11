import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';

jest.mock('@/components/auth-shell', () => {
  const { Text, View } = require('react-native');
  return {
    AuthShell: ({ title, footer }: { title: string; footer: unknown }) => (
      <View>
        <Text>{title}</Text>
        {footer}
      </View>
    ),
  };
});

import { UpdateRequired } from '@/components/update-required';
import { useToastStore } from '@/store/toast';

describe('update required screen', () => {
  it('opens the store page from the button', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const screen = await render(<UpdateRequired storeLink="https://play.google.com/x" />);
    expect(screen.getByText('Uppdatera appen')).toBeTruthy();
    await fireEvent.press(screen.getByText('Uppdatera'));
    expect(openURL).toHaveBeenCalledWith('https://play.google.com/x');
  });

  it('tells the user when the store page cannot be opened', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no store'));
    useToastStore.setState({ toast: null });
    const screen = await render(<UpdateRequired storeLink="https://play.google.com/x" />);
    await fireEvent.press(screen.getByText('Uppdatera'));
    await waitFor(() =>
      expect(useToastStore.getState().toast?.message).toBe('Kunde inte öppna butiken. Testa igen.'),
    );
  });
});
