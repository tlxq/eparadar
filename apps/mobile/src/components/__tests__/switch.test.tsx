import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import { Switch } from '@/components/switch';
import { haptic } from '@/lib/haptics';

describe('Switch', () => {
  it('passes the new value on without a buzz', async () => {
    const onValueChange = jest.fn<(value: boolean) => void>();
    const view = await render(<Switch testID="s" value={false} onValueChange={onValueChange} />);
    fireEvent(view.getByTestId('s'), 'valueChange', true);
    expect(haptic).not.toHaveBeenCalled();
    expect(onValueChange).toHaveBeenCalledWith(true);
  });
});
