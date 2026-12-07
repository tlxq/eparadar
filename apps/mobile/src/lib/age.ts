export const BIRTH_DATE_PLACEHOLDER = 'ÅÅÅÅ-MM-DD';

export function formatBirthDateInput(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

export function birthDateError(input: string, now = new Date()): string | null {
  const value = input.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return 'Skriv hela datumet med siffror: år, månad och dag.';
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  if (!real || year < 1900 || date.getTime() > today) return 'Det datumet ser inte rätt ut.';
  return null;
}
