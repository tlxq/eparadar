const CAR_MAKES = [
  'Audi',
  'BMW',
  'Chevrolet',
  'Citroën',
  'Fiat',
  'Ford',
  'Honda',
  'Hyundai',
  'Kia',
  'Mazda',
  'Mercedes-Benz',
  'Mitsubishi',
  'Nissan',
  'Opel',
  'Peugeot',
  'Renault',
  'Saab',
  'Seat',
  'Skoda',
  'Toyota',
  'Volkswagen',
  'Volvo',
];

const MAX_SUGGESTIONS = 4;

export function suggestMakes(query: string): string[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const starts = CAR_MAKES.filter((make) => make.toLowerCase().startsWith(needle));
  const contains = CAR_MAKES.filter(
    (make) => !starts.includes(make) && make.toLowerCase().includes(needle),
  );
  return [...starts, ...contains]
    .filter((make) => make.toLowerCase() !== needle)
    .slice(0, MAX_SUGGESTIONS);
}

const FIRST_CAR_YEAR = 1950;
export const DEFAULT_PICKER_YEAR = 1990;

export function carYears(now = new Date()): number[] {
  const last = now.getFullYear() + 1;
  return Array.from({ length: last - FIRST_CAR_YEAR + 1 }, (_, i) => last - i);
}
