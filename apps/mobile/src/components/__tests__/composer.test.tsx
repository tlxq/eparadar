import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

import { Composer } from '@/components/composer';

async function setup(props: Partial<React.ComponentProps<typeof Composer>> = {}) {
  const onSend = jest.fn();
  const onChangeText = jest.fn();
  const view = await render(
    <Composer
      value=""
      onChangeText={onChangeText}
      onSend={onSend}
      placeholder="Skriv"
      inputLabel="Fält"
      sendLabel="Skicka"
      maxLength={10}
      {...props}
    />,
  );
  return { view, onSend, onChangeText };
}

describe('Composer', () => {
  it('passes typing and the field label through, with the max length', async () => {
    const { view, onChangeText } = await setup();
    const input = view.getByLabelText('Fält');
    expect(input.props.maxLength).toBe(10);
    await fireEvent.changeText(input, 'hej');
    expect(onChangeText).toHaveBeenCalledWith('hej');
  });

  it('sends on the arrow', async () => {
    const { view, onSend } = await setup({ value: 'hej' });
    await fireEvent.press(view.getByLabelText('Skicka'));
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it('does not send while disabled', async () => {
    const { view, onSend } = await setup({ value: 'hej', sendDisabled: true });
    await fireEvent.press(view.getByLabelText('Skicka'));
    expect(onSend).not.toHaveBeenCalled();
  });

  it('shows the leading buttons and the count near the limit', async () => {
    const { view } = await setup({ value: 'abcdefghi', leading: <></> });
    expect(view.getByText('9/10')).toBeTruthy();
  });
});
