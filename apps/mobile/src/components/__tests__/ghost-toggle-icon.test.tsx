import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { ICONS } from '@eparadar/icons';
import { GhostToggleIcon } from '@/components/ghost-toggle-icon';

describe('GhostToggleIcon', () => {
  it('marks ghost mode off', async () => {
    const view = await render(<GhostToggleIcon size={20} color="#fff" on={false} />);
    expect(view.getByTestId('ghost-icon-off')).toBeTruthy();
    expect(view.queryByTestId('ghost-icon-on')).toBeNull();
  });

  it('marks ghost mode on', async () => {
    const view = await render(<GhostToggleIcon size={20} color="#fff" on />);
    expect(view.getByTestId('ghost-icon-on')).toBeTruthy();
    expect(view.queryByTestId('ghost-icon-off')).toBeNull();
  });

  it('draws the Phosphor ghost in both weights so the fade can cross them', async () => {
    const view = await render(<GhostToggleIcon size={20} color="#fff" on />);
    const json = JSON.stringify(view.toJSON());
    expect(json).toContain(ICONS.ghost.regular[0].d);
    expect(json).toContain(ICONS.ghost.fill[0].d);
  });
});
