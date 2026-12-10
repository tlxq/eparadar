import { Stack } from 'expo-router';

import { webScreenLayout } from '@/components/app-only';

const authScreenLayout = webScreenLayout('auth');

export const unstable_settings = { initialRouteName: 'start' };

export default function AuthLayout() {
  return <Stack screenLayout={authScreenLayout} screenOptions={{ headerShown: false }} />;
}
