import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { TextInput } from 'react-native';

import { MeetupForm } from '@/features/meetups/meetup-form';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

async function renderForm() {
  const onSubmit = jest.fn();
  const screen = await render(
    <MeetupForm
      heading="Ny träff"
      submitLabel="Placera"
      submitIcon="location"
      pending={false}
      onSubmit={onSubmit}
    />,
  );
  return { ...screen, onSubmit };
}

describe('MeetupForm', () => {
  it('shows the name error and focuses the field when the name is empty', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockImplementation(() => {});
    const { getByRole, getByText, onSubmit } = await renderForm();
    await fireEvent.press(getByRole('button', { name: 'Placera' }));
    expect(getByText('Ge träffen ett namn först.')).toBeTruthy();
    expect(focus).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    focus.mockRestore();
  });

  it('shows the whole vibe description', async () => {
    const { getByText } = await renderForm();
    expect(getByText('Köra runt i stan').props.numberOfLines).toBeUndefined();
  });

  it('submits a trimmed name', async () => {
    const { getByRole, getByLabelText, onSubmit } = await renderForm();
    await fireEvent.changeText(getByLabelText('Namn på träffen'), '  Fika  ');
    await fireEvent.press(getByRole('button', { name: 'Placera' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: 'Fika' }));
  });
});
