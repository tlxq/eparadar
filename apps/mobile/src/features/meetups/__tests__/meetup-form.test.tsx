import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { TextInput } from 'react-native';

import { useConfirmStore } from '@/store/confirm';
import { MeetupForm } from '@/features/meetups/meetup-form';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

const mockBack = jest.fn();
const mockPrevent = jest.fn();
const mockDispatch = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
  useNavigation: () => ({ dispatch: mockDispatch }),
}));
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: (prevent: boolean, callback: unknown) => mockPrevent(prevent, callback),
  HeaderHeightContext: require('react').createContext(undefined),
}));

async function renderForm() {
  const onSubmit = jest.fn(async (_values: unknown) => true);
  const onMove = jest.fn();
  const screen = await render(
    <MeetupForm
      heading="Ny träff"
      submitLabel="Skapa träff"
      pending={false}
      onMove={onMove}
      onSubmit={onSubmit}
    />,
  );
  return { ...screen, onSubmit, onMove };
}

describe('MeetupForm', () => {
  it('shows the name error and focuses the field when the name is empty', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockImplementation(() => {});
    const { getByRole, getByText, onSubmit } = await renderForm();
    await fireEvent.press(getByRole('button', { name: 'Skapa träff' }));
    expect(getByText('Ge träffen ett namn först.')).toBeTruthy();
    expect(focus).toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    focus.mockRestore();
  });

  it('shows the kinds as one row of chips and submits the picked one', async () => {
    const { getByRole, getByLabelText, onSubmit } = await renderForm();
    expect(getByRole('radio', { name: 'Cruising' })).toBeTruthy();
    await fireEvent.press(getByRole('radio', { name: 'Snack' }));
    await fireEvent.changeText(getByLabelText('Namn på träffen'), 'Bilträff');
    await fireEvent.press(getByRole('button', { name: 'Skapa träff' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ vibe: 'hang' }));
  });

  it('shows the description counter only from 250 characters', async () => {
    const { getByLabelText, queryByText } = await renderForm();
    await fireEvent.changeText(getByLabelText('Beskrivning (valfritt)'), 'a'.repeat(249));
    expect(queryByText('249/300')).toBeNull();
    await fireEvent.changeText(getByLabelText('Beskrivning (valfritt)'), 'a'.repeat(250));
    expect(queryByText('250/300')).toBeTruthy();
  });

  it('submits a trimmed name', async () => {
    const { getByRole, getByLabelText, onSubmit } = await renderForm();
    await fireEvent.changeText(getByLabelText('Namn på träffen'), '  Bilträff  ');
    await fireEvent.press(getByRole('button', { name: 'Skapa träff' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: 'Bilträff' }));
  });

  describe('leaving', () => {
    beforeEach(() => {
      mockBack.mockClear();
      mockPrevent.mockClear();
      mockDispatch.mockClear();
      useConfirmStore.setState({ request: null });
    });

    const lastPrevent = () =>
      mockPrevent.mock.calls.at(-1) as unknown as [boolean, (e: unknown) => void];

    it('does not guard an untouched form and guards a changed one', async () => {
      const { getByLabelText } = await renderForm();
      expect(lastPrevent()[0]).toBe(false);
      await fireEvent.changeText(getByLabelText('Namn på träffen'), 'Bilträff');
      expect(lastPrevent()[0]).toBe(true);
    });

    it('asks before discarding and lets go on yes', async () => {
      const { getByLabelText } = await renderForm();
      await fireEvent.changeText(getByLabelText('Namn på träffen'), 'Bilträff');
      const action = { type: 'GO_BACK' };
      await act(async () => {
        lastPrevent()[1]({ data: { action } });
      });
      expect(useConfirmStore.getState().request?.title).toBe('Släng ändringarna?');
      expect(mockDispatch).not.toHaveBeenCalled();
      await act(async () => {
        useConfirmStore.getState().answer(true);
      });
      expect(mockDispatch).toHaveBeenCalledWith(action);
    });

    it('goes back without asking after a save', async () => {
      const { getByRole, getByLabelText } = await renderForm();
      await fireEvent.changeText(getByLabelText('Namn på träffen'), 'Bilträff');
      await fireEvent.press(getByRole('button', { name: 'Skapa träff' }));
      expect(mockBack).toHaveBeenCalledTimes(1);
      const action = { type: 'GO_BACK' };
      await act(async () => {
        lastPrevent()[1]({ data: { action } });
      });
      expect(useConfirmStore.getState().request).toBeNull();
      expect(mockDispatch).toHaveBeenCalledWith(action);
    });

    it('moves straight away when nothing is changed', async () => {
      const { getByRole, onMove } = await renderForm();
      await fireEvent.press(getByRole('button', { name: 'Flytta på kartan' }));
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(useConfirmStore.getState().request).toBeNull();
    });

    it('saves first when moving with unsaved changes', async () => {
      const { getByRole, getByLabelText, onMove, onSubmit } = await renderForm();
      await fireEvent.changeText(getByLabelText('Namn på träffen'), 'Bilträff');
      void fireEvent.press(getByRole('button', { name: 'Flytta på kartan' }));
      await waitFor(() => expect(useConfirmStore.getState().request).not.toBeNull());
      expect(onMove).not.toHaveBeenCalled();
      expect(useConfirmStore.getState().request?.title).toBe('Spara ändringarna först?');
      await act(async () => {
        useConfirmStore.getState().answer(true);
      });
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: 'Bilträff' }));
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(mockBack).not.toHaveBeenCalled();
    });

    it('stays on the form when the move question is cancelled', async () => {
      const { getByRole, getByLabelText, onMove, onSubmit } = await renderForm();
      await fireEvent.changeText(getByLabelText('Namn på träffen'), 'Bilträff');
      void fireEvent.press(getByRole('button', { name: 'Flytta på kartan' }));
      await waitFor(() => expect(useConfirmStore.getState().request).not.toBeNull());
      await act(async () => {
        useConfirmStore.getState().answer(false);
      });
      expect(onSubmit).not.toHaveBeenCalled();
      expect(onMove).not.toHaveBeenCalled();
    });
  });
});
