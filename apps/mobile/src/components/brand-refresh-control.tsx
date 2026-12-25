import { RefreshControl, type RefreshControlProps } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

type BrandRefreshControlProps = Omit<RefreshControlProps, 'progressViewOffset'> & {
  headerHeight?: number;
};

export function BrandRefreshControl({ headerHeight, ...props }: BrandRefreshControlProps) {
  const theme = useTheme();
  return (
    <RefreshControl
      tintColor={theme.brand}
      colors={[theme.brand]}
      progressBackgroundColor={theme.backgroundElement}
      progressViewOffset={headerHeight}
      {...props}
    />
  );
}
