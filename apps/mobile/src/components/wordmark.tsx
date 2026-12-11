import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { WORDMARK_RATIO, WORDMARK_XML } from '@/components/wordmark-xml';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

type WordmarkProps = {
  width: number;
  decorative?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Wordmark({ width, decorative, style }: WordmarkProps) {
  const theme = useTheme();
  const height = width / WORDMARK_RATIO;
  return (
    <View
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : t('common.appName')}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      style={[{ width, height }, style]}
    >
      <SvgXml
        xml={WORDMARK_XML.replace('{brand}', theme.brand)}
        color={theme.text}
        width={width}
        height={height}
      />
    </View>
  );
}
