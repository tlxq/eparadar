import { createContext, useContext } from 'react';

import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

const ForcedScheme = createContext<'light' | 'dark' | null>(null);

export const ThemeScheme = ForcedScheme.Provider;

export function useTheme() {
  const forced = useContext(ForcedScheme);
  const scheme = useColorScheme();
  const theme = forced ?? (scheme === 'unspecified' ? 'light' : scheme);

  return Colors[theme];
}
