import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { GhostIcon } from '@/components/ghost-icon';

describe('GhostIcon', () => {
  it('is an outline when ghost mode is off', async () => {
    const view = await render(<GhostIcon size={22} color="#fff" on={false} />);
    expect(view.getByTestId('ghost-icon-off')).toBeTruthy();
    expect(view.queryByTestId('ghost-icon-on')).toBeNull();
  });

  it('is filled when ghost mode is on', async () => {
    const view = await render(<GhostIcon size={22} color="#fff" on />);
    expect(view.getByTestId('ghost-icon-on')).toBeTruthy();
    expect(view.queryByTestId('ghost-icon-off')).toBeNull();
  });
});
