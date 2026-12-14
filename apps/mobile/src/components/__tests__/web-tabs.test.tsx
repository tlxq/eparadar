import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';

import { webScreenLayout } from '@/components/app-only';

let mockFocused = true;

jest.mock('@/lib/platform', () => ({ ON_WEB: true }));
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn() },
  useIsFocused: () => mockFocused,
}));

async function renderTab(focused: boolean) {
  mockFocused = focused;
  const Layout = webScreenLayout('tabs')!;
  const view = await render(
    <Layout route={{ name: 'feed' }}>
      <Text>Flöde</Text>
    </Layout>,
  );
  const tree = view.toJSON();
  return StyleSheet.flatten((tree as { props: Record<string, unknown> }).props.style as object);
}

describe('web tabs', () => {
  it('shows the focused tab', async () => {
    expect(await renderTab(true)).not.toMatchObject({ display: 'none' });
  });

  it('hides a tab that is not focused, so tabs never draw over each other', async () => {
    expect(await renderTab(false)).toMatchObject({ display: 'none' });
  });
});
