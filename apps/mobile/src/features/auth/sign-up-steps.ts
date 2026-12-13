import { Platform } from 'react-native';

const STEPS = ['birthDate', 'account', 'code', 'name', 'friends', 'location', 'car'] as const;
const WEB_STEPS = STEPS.slice(0, STEPS.indexOf('name') + 1);

type SignUpStep = (typeof STEPS)[number];

export function signUpProgress(step: SignUpStep): { step: number; total: number } {
  const steps: readonly SignUpStep[] = Platform.OS === 'web' ? WEB_STEPS : STEPS;
  return { step: steps.indexOf(step) + 1, total: steps.length };
}
