import { FontFamilies } from './fonts';

const inter = FontFamilies.inter;
const fredoka = FontFamilies.fredoka;

export const Typography = {
  title: { fontSize: 34, lineHeight: 40, fontFamily: fredoka.semiBold },
  display: { fontSize: 28, lineHeight: 34, fontFamily: fredoka.semiBold },
  subtitle: { fontSize: 22, lineHeight: 28, fontFamily: fredoka.semiBold },
  lead: { fontSize: 18, lineHeight: 26, fontFamily: inter.regular },
  headline: { fontSize: 17, lineHeight: 22, fontFamily: inter.semiBold, letterSpacing: -0.2 },
  headlineBold: { fontSize: 17, lineHeight: 22, fontFamily: inter.extraBold, letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 22, fontFamily: inter.regular },
  paragraph: { fontSize: 16, lineHeight: 24, fontFamily: inter.regular },
  input: { fontSize: 16, fontFamily: inter.regular },
  button: { fontSize: 16, fontFamily: inter.bold },
  buttonSmall: { fontSize: 14, fontFamily: inter.semiBold },
  small: { fontSize: 14, lineHeight: 20, fontFamily: inter.medium },
  smallBold: { fontSize: 14, lineHeight: 20, fontFamily: inter.semiBold },
  link: { fontSize: 14, lineHeight: 30, fontFamily: inter.medium },
  linkPrimary: { fontSize: 14, lineHeight: 30, fontFamily: inter.semiBold },
  error: { fontSize: 13, lineHeight: 18, fontFamily: inter.medium },
  caption: { fontSize: 12, lineHeight: 16, fontFamily: inter.semiBold },
  captionBold: { fontSize: 12, lineHeight: 16, fontFamily: inter.bold },
  code: { fontSize: 12 },
  tabLabel: { fontSize: 11, lineHeight: 14 },
  badge: { fontSize: 11, lineHeight: 14, fontFamily: inter.bold },
  codeDigit: { fontSize: 24, lineHeight: 30 },
  emoji: { fontSize: 26, lineHeight: 32 },
} as const;
