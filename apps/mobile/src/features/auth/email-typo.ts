const KNOWN_DOMAINS = [
  'gmail.com',
  'googlemail.com',
  'hotmail.com',
  'hotmail.se',
  'outlook.com',
  'outlook.se',
  'live.com',
  'live.se',
  'icloud.com',
  'me.com',
  'yahoo.com',
  'yahoo.se',
  'msn.com',
  'telia.com',
  'protonmail.com',
  'proton.me',
  'mail.com',
  'gmx.com',
  'aol.com',
  'tutanota.com',
];

const MIN_FUZZY_LENGTH = 8;
const MAX_WRONG_ENDING = 3;

function distance(a: string, b: string): number {
  const rows: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

function closestDomain(domain: string): string | null {
  const name = domain.split('.')[0];
  const ending = domain.slice(name.length + 1);
  let best: { domain: string; score: number } | null = null;
  for (const known of KNOWN_DOMAINS) {
    if (known.length < MIN_FUZZY_LENGTH) continue;
    const knownName = known.split('.')[0];
    const sameNameWrongEnding =
      name === knownName && known.endsWith('.com') && ending.length <= MAX_WRONG_ENDING;
    const score = sameNameWrongEnding ? 1 : distance(domain, known);
    if (score <= 1 && (!best || score < best.score)) best = { domain: known, score };
  }
  return best?.domain ?? null;
}

export function suggestEmail(input: string): string | null {
  const value = input.trim();
  const at = value.lastIndexOf('@');
  if (at < 1 || value.indexOf('@') !== at) return null;
  const local = value.slice(0, at);
  const domain = value.slice(at + 1).toLowerCase();
  if (!domain.includes('.') || KNOWN_DOMAINS.includes(domain)) return null;
  const closest = closestDomain(domain);
  return closest ? `${local}@${closest}` : null;
}
