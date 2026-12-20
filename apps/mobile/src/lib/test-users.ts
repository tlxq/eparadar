import type { AppEnv } from '@/lib/app-env';

export type TestUser = { email: string; username: string; displayName: string };

export const TEST_USER_PASSWORD = 'testtest';

export const TEST_USERS: TestUser[] = [
  { email: 'test@test.se', username: 'alva', displayName: 'Alva Sund' },
  { email: 'ella@test.se', username: 'ella', displayName: 'Ella Ek' },
  { email: 'liam@test.se', username: 'liam', displayName: 'Liam Berg' },
  { email: 'saga@test.se', username: 'saga', displayName: 'Saga Lind' },
  { email: 'noah@test.se', username: 'noah', displayName: 'Noah Holm' },
  { email: 'elsa@test.se', username: 'elsa', displayName: 'Elsa Strand' },
  { email: 'moa@test.se', username: 'moa', displayName: 'Moa Dahl' },
  { email: 'vilgot@test.se', username: 'vilgot', displayName: 'Vilgot Nyberg' },
  { email: 'ines@test.se', username: 'ines', displayName: 'Ines Kvist' },
  { email: 'hugo@test.se', username: 'hugo', displayName: 'Hugo Sjö' },
];

export function canSwitchTestUser(env: AppEnv, dev: boolean): boolean {
  return dev && env === 'local';
}
