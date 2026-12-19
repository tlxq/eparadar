import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { createRef } from 'react';
import { StyleSheet, type TextInputInstance } from 'react-native';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

import { SearchField } from '@/components/search-field';
import { TextField } from '@/components/text-field';
import { Colors } from '@/constants/theme';

describe('TextField', () => {
  it('draws the focus border in the brand shade that reads on a light surface', async () => {
    const view = await render(<TextField label="Namn" value="" onChangeText={jest.fn()} />);
    const input = view.getByLabelText('Namn');
    await fireEvent(input, 'focus');
    expect(StyleSheet.flatten(view.getByLabelText('Namn').props.style).borderColor).toBe(
      Colors.light.brandOnSurface,
    );
  });

  it('moves focus to the next field on Enter', async () => {
    const nextRef = createRef<TextInputInstance>();
    const focus = jest.fn();
    const onSubmitEditing = jest.fn();

    const screen = await render(
      <>
        <TextField label="Märke" nextField={nextRef} onSubmitEditing={onSubmitEditing} />
        <TextField label="Modell" ref={nextRef} />
      </>,
    );
    (nextRef.current as unknown as { focus: () => void }).focus = focus;

    const first = screen.getByLabelText('Märke');
    expect(first.props.returnKeyType).toBe('next');
    fireEvent(first, 'submitEditing', { nativeEvent: { text: '' } });

    expect(focus).toHaveBeenCalledTimes(1);
    expect(onSubmitEditing).toHaveBeenCalledTimes(1);
  });

  it('leaves the return key alone without a next field', async () => {
    const screen = await render(<TextField label="Namn" />);
    expect(screen.getByLabelText('Namn').props.returnKeyType).toBeUndefined();
  });

  it('uses done as the return key when Enter saves', async () => {
    const screen = await render(<TextField label="Namn" onSubmitEditing={() => {}} />);
    expect(screen.getByLabelText('Namn').props.returnKeyType).toBe('done');
  });

  it('marks an optional field in its label', async () => {
    const screen = await render(<TextField label="Smeknamn" optional />);
    expect(screen.getByText('Smeknamn (valfritt)')).toBeTruthy();
    expect(screen.getByLabelText('Smeknamn (valfritt)')).toBeTruthy();
  });

  it('reads the hint as the accessibility hint, and the error over it', async () => {
    const screen = await render(<TextField label="Namn" hint="Syns för polare" />);
    expect(screen.getByLabelText('Namn').props.accessibilityHint).toBe('Syns för polare');
    await screen.rerender(
      <TextField label="Namn" hint="Syns för polare" error="Skriv ett namn." />,
    );
    expect(screen.getByLabelText('Namn').props.accessibilityHint).toBe('Skriv ett namn.');
  });

  it('counts characters from 80 percent of the limit', async () => {
    const screen = await render(<TextField label="Namn" maxLength={10} value="1234567" />);
    expect(screen.queryByText('7/10')).toBeNull();
    await screen.rerender(<TextField label="Namn" maxLength={10} value="12345678" />);
    expect(screen.getByText('8/10')).toBeTruthy();
    expect(screen.getByLabelText('8 av 10 tecken')).toBeTruthy();
  });

  it('hides the count when counter is off', async () => {
    const screen = await render(
      <TextField label="År" maxLength={4} value="2026" counter={false} />,
    );
    expect(screen.queryByText('4/4')).toBeNull();
  });
});

describe('SearchField', () => {
  it('clears the search with the clear button', async () => {
    const onChangeText = jest.fn();
    const screen = await render(<SearchField label="Sök" value="" onChangeText={onChangeText} />);
    expect(screen.queryByLabelText('Rensa sökning')).toBeNull();
    await screen.rerender(<SearchField label="Sök" value="kim" onChangeText={onChangeText} />);
    await fireEvent.press(screen.getByLabelText('Rensa sökning'));
    expect(onChangeText).toHaveBeenCalledWith('');
  });
  it('keeps the same text box when the first letter shows the clear button', async () => {
    const ref = createRef<TextInputInstance>();
    const screen = await render(
      <SearchField ref={ref} label="Sök" value="" onChangeText={jest.fn()} />,
    );
    const before = ref.current;
    await screen.rerender(<SearchField ref={ref} label="Sök" value="k" onChangeText={jest.fn()} />);
    expect(ref.current === before).toBe(true);
  });
});
