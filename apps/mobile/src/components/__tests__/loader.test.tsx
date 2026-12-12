import { describe, expect, it } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { Loader } from '@/components/loader';

describe('Loader', () => {
  it('is a progressbar labelled Laddar', async () => {
    const view = await render(<Loader />);
    const bar = view.getByRole('progressbar');
    expect(bar.props.accessibilityLabel).toBe('Laddar');
  });

  it('takes its own label', async () => {
    const view = await render(<Loader label="Laddar fler inlägg" />);
    expect(view.getByLabelText('Laddar fler inlägg')).toBeTruthy();
  });
});
