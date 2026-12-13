import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { Avatar } from '@/components/avatar';

jest.mock('@/hooks/use-signed-url', () => ({ useSignedUrl: () => ({ data: null }) }));

describe('Avatar', () => {
  it('shows one letter and no ring by default', async () => {
    const view = await render(<Avatar name="anna lind" />);
    expect(view.getByText('A')).toBeTruthy();
    expect(view.queryByTestId('avatar-ring')).toBeNull();
  });

  it('draws the ring in the given colour and keeps the outer size', async () => {
    const view = await render(<Avatar name="Anna" size={48} ring="#FF8A3D" />);
    const ring = view.getByTestId('avatar-ring');
    expect(ring.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ borderColor: '#FF8A3D', width: 48 })]),
    );
  });
});
