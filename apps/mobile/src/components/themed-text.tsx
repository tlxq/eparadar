import type { ComponentProps } from 'react';
import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { Fonts, ThemeColor, Typography } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ON_WEB } from '@/lib/platform';

type ThemedTextProps = TextProps & {
  ref?: ComponentProps<typeof Text>['ref'];
  type?:
    | 'default'
    | 'title'
    | 'subtitle'
    | 'headline'
    | 'headlineBold'
    | 'paragraph'
    | 'small'
    | 'smallBold'
    | 'caption'
    | 'captionBold'
    | 'link'
    | 'linkPrimary'
    | 'error'
    | 'code'
    | 'codeDigit';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  const colorOverride: Partial<Record<NonNullable<ThemedTextProps['type']>, ThemeColor>> = {
    linkPrimary: 'brandOnSurface',
    error: 'danger',
  };
  const resolvedColor = themeColor ?? colorOverride[type] ?? 'text';

  const heading =
    type === 'title' || type === 'subtitle' || type === 'headline' || type === 'headlineBold';

  return (
    <Text
      textBreakStrategy="balanced"
      lineBreakStrategyIOS="standard"
      style={[
        { color: theme[resolvedColor] },
        ON_WEB && (heading ? wrap.balance : wrap.pretty),
        styles[type],
        style,
      ]}
      {...rest}
    />
  );
}

type WebTextStyle = TextStyle & { textWrap?: 'balance' | 'pretty' };

const wrap: Record<'balance' | 'pretty', WebTextStyle> = {
  balance: { textWrap: 'balance' },
  pretty: { textWrap: 'pretty' },
};

const styles = StyleSheet.create({
  default: Typography.body,
  title: Typography.title,
  subtitle: Typography.subtitle,
  headline: Typography.headline,
  headlineBold: Typography.headlineBold,
  paragraph: Typography.paragraph,
  small: Typography.small,
  smallBold: Typography.smallBold,
  caption: Typography.caption,
  captionBold: Typography.captionBold,
  link: Typography.link,
  linkPrimary: Typography.linkPrimary,
  error: Typography.error,
  code: {
    ...Typography.code,
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
  },
  codeDigit: {
    ...Typography.codeDigit,
    fontFamily: Fonts.mono,
    fontWeight: '700',
  },
});
