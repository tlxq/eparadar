import { USERNAME_MAX } from '@/features/auth/validation';

const DIGITS = 2;

export function usernameCandidate(base: string, random: () => number = Math.random): string {
  const number = 10 + Math.floor(random() * 90);
  return `${base.slice(0, USERNAME_MAX - DIGITS)}${number}`;
}
