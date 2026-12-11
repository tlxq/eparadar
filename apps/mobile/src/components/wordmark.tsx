import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { WORDMARK_RATIO, WORDMARK_XML } from '@/components/wordmark-xml';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

type WordmarkProps = {
  width: number;
  style?: StyleProp<ViewStyle>;
};

export function Wordmark({ width, style }: WordmarkProps) {
  const theme = useTheme();
  const height = width / WORDMARK_RATIO;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('common.appName')}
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
