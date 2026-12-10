import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

export default function TabsIndex() {
  return <Redirect href={Platform.OS === 'web' ? '/profile' : '/karta'} />;
}
