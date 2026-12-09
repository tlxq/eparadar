import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import { Switch } from '@/components/switch';
import { toggleHaptic } from '@/lib/haptics';

describe('Switch', () => {
  it('ticks and passes the new value on', async () => {
    const onValueChange = jest.fn<(value: boolean) => void>();
    const view = await render(<Switch testID="s" value={false} onValueChange={onValueChange} />);
    fireEvent(view.getByTestId('s'), 'valueChange', true);
    expect(toggleHaptic).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(true);
  });
});
