import { RefreshControl, type RefreshControlProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

export function BrandRefreshControl(props: RefreshControlProps) {
  const theme = useTheme();
  return (
    <RefreshControl
      tintColor={theme.brand}
      colors={[theme.brand]}
      progressBackgroundColor={theme.backgroundElement}
      {...props}
    />
  );
}
