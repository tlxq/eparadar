import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('@/lib/picture-run', () => ({ PICTURE_RUN: true }));

import { TextField } from '@/components/text-field';

describe('TextField in a picture run', () => {
  it('hides the blinking caret so two runs give the same picture', async () => {
    const screen = await render(<TextField label="Namn" />);
    expect(screen.getByLabelText('Namn').props.caretHidden).toBe(true);
  });
});
