import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { createRef } from 'react';
import type { TextInputInstance } from 'react-native';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

import { TextField } from '@/components/text-field';

describe('TextField', () => {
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
});
