import { useWindowDimensions } from 'react-native';
import { ON_WEB } from '@/lib/platform';

const WIDE_AUTH_WIDTH = 900;

export function useWideAuth() {
  const { width } = useWindowDimensions();
  return ON_WEB && width >= WIDE_AUTH_WIDTH;
}
