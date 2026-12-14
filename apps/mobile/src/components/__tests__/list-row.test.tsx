import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { ListRow } from '@/components/list-row';

describe('ListRow', () => {
  it('keeps the action outside the row tap, so a button never sits inside a button', async () => {
    const openRow = jest.fn();
    const add = jest.fn();
    await render(
      <ListRow
        title="Kim"
        onPress={openRow}
        action={
          <Pressable accessibilityRole="button" onPress={add}>
            <Text>Lägg till</Text>
          </Pressable>
        }
      />,
    );
    const row = screen.getByRole('button', { name: 'Kim' });
    expect(within(row).queryByText('Lägg till')).toBeNull();
    fireEvent.press(screen.getByText('Lägg till'));
    expect(add).toHaveBeenCalled();
    expect(openRow).not.toHaveBeenCalled();
  });
});
