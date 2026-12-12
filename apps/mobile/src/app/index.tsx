import { Redirect } from 'expo-router';

import { signedInHome } from '@/lib/web-return';
import { useAuthStore } from '@/store/auth';

export default function Index() {
  const signedIn = useAuthStore((state) => !!state.session);
  return <Redirect href={signedIn ? signedInHome() : '/start'} />;
}
