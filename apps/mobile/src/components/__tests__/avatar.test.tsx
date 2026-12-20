import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { AvatarInk } from '@eparadar/theme/colors';

import { Avatar } from '@/components/avatar';

jest.mock('@/hooks/use-signed-url', () => ({ useSignedUrl: () => ({ data: null }) }));

describe('Avatar', () => {
  it('shows one letter', async () => {
    const view = await render(<Avatar name="anna lind" />);
    expect(view.getByText('A')).toBeTruthy();
  });

  it('draws the initial in the avatar ink', async () => {
    const view = await render(<Avatar name="Anna" />);
    expect(StyleSheet.flatten(view.getByText('A').props.style).color).toBe(AvatarInk);
  });
});
