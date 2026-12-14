import { Colors } from '@eparadar/theme/colors';
import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

import { Wordmark } from '@/components/wordmark';
import { ThemeScheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

jest.mock('react-native-svg', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    SvgXml: ({ color, xml }: { color: string; xml: string }) => (
      <View testID="wordmark-svg" accessibilityHint={xml} accessibilityValue={{ text: color }} />
    ),
  };
});
jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));

describe('Wordmark', () => {
  it('draws the letters in the text colour of the page theme', async () => {
    await render(<Wordmark width={200} />);
    expect(screen.getByLabelText(t('common.appName'))).toBeTruthy();
    const svg = screen.getByTestId('wordmark-svg');
    expect(svg.props.accessibilityValue.text).toBe(Colors.light.text);
    expect(svg.props.accessibilityHint).toContain(Colors.light.brand);
    expect(svg.props.accessibilityHint).not.toContain('aria-label');
  });

  it('follows a forced dark scheme without leaking it to siblings', async () => {
    await render(
      <View>
        <ThemeScheme value="dark">
          <Wordmark width={200} />
        </ThemeScheme>
        <Wordmark width={100} />
      </View>,
    );
    const [forced, page] = screen.getAllByTestId('wordmark-svg');
    expect(forced.props.accessibilityValue.text).toBe(Colors.dark.text);
    expect(page.props.accessibilityValue.text).toBe(Colors.light.text);
  });

  it('stays out of the screen reader when decorative', async () => {
    await render(<Wordmark width={200} decorative />);
    expect(screen.queryByLabelText(t('common.appName'))).toBeNull();
    expect(screen.getByTestId('wordmark-svg', { includeHiddenElements: true })).toBeTruthy();
  });
});
