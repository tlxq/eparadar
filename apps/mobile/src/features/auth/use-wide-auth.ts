import { Platform, useWindowDimensions } from 'react-native';

const WIDE_AUTH_WIDTH = 900;

export function useWideAuth() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_AUTH_WIDTH;
}
