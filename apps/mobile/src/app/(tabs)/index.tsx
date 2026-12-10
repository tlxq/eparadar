import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

import { takeWebReturn } from '@/lib/web-return';

export default function TabsIndex() {
  if (Platform.OS !== 'web') return <Redirect href="/karta" />;
  return <Redirect href={takeWebReturn() ?? '/profile'} />;
}
