import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

import { BrandRefreshControl } from '@/components/brand-refresh-control';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native/Libraries/Components/RefreshControl/RefreshControl', () => {
  const { View: Host } = jest.requireActual<typeof import('react-native')>('react-native');
  return { __esModule: true, default: Host };
});

describe('BrandRefreshControl', () => {
  it('opens the spinner below the header it is given', async () => {
    const view = await render(
      <BrandRefreshControl refreshing={false} onRefresh={() => {}} headerHeight={72} />,
    );
    expect(view.toJSON()!.props.progressViewOffset).toBe(72);
  });
});
