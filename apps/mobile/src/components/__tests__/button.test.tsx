import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { Colors } from '@/constants/theme';

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'light',
}));

describe('Button', () => {
  it.each([
    ['danger', Colors.light.onDanger],
    ['success', Colors.light.onSuccess],
    ['brand', Colors.light.brandText],
  ] as const)('draws the %s primary label in its on-colour', async (tone, expected) => {
    const view = await render(<Button label="Ja" tone={tone} onPress={jest.fn()} />);
    expect(StyleSheet.flatten(view.getByText('Ja').props.style).color).toBe(expected);
  });
});
