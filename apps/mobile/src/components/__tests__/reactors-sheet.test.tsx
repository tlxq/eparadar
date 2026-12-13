import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ReactorsSheet } from '@/components/reactors-sheet';

jest.mock('@/hooks/use-signed-url', () => ({ useSignedUrl: () => ({ data: null }) }));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 34 },
};

describe('ReactorsSheet', () => {
  it('lists each reactor with the emoji and a label that reads both', async () => {
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ReactorsSheet
          reactors={[
            { userId: 'u1', name: 'Alva Ek', avatarPath: null, emoji: '🔥 😂' },
            { userId: 'u2', name: 'Du', avatarPath: null, emoji: '👍' },
          ]}
          onClose={() => {}}
        />
      </SafeAreaProvider>,
    );

    expect(screen.getByText('Reaktioner')).toBeTruthy();
    expect(screen.getByText('Alva Ek')).toBeTruthy();
    expect(screen.getByText('🔥 😂')).toBeTruthy();
    expect(screen.getByLabelText('Du 👍')).toBeTruthy();
  });

  it('shows nothing when there are no reactors to show', async () => {
    const screen = await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <ReactorsSheet reactors={null} onClose={() => {}} />
      </SafeAreaProvider>,
    );

    expect(screen.queryByText('Reaktioner')).toBeNull();
  });
});
