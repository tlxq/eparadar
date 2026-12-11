import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { RadarHero } from '@/features/friends/components/radar-hero';

const mockReduced = jest.fn<() => boolean>();

jest.mock('@/hooks/use-color-scheme', () => ({
  useColorScheme: () => 'dark',
}));

jest.mock('@/hooks/use-reduced-motion', () => ({
  useReducedMotion: () => mockReduced(),
}));

afterEach(() => {
  jest.restoreAllMocks();
});

describe('RadarHero', () => {
  it('starts no animation when the device asks for reduced motion', async () => {
    mockReduced.mockReturnValue(true);
    const loop = jest.spyOn(Animated, 'loop');
    await render(<RadarHero blipCount={2} />);
    expect(loop).not.toHaveBeenCalled();
  });

  it('sweeps and pulses otherwise', async () => {
    mockReduced.mockReturnValue(false);
    const loop = jest.spyOn(Animated, 'loop');
    await render(<RadarHero blipCount={2} />);
    expect(loop).toHaveBeenCalledTimes(3);
  });
});
