import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const WEIGHTS = ['regular', 'fill', 'duotone'];
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const drawing = (weight, name) =>
  here(
    `../../../node_modules/@phosphor-icons/core/assets/${weight}/${name}${weight === 'regular' ? '' : `-${weight}`}.svg`,
  );

const names = JSON.parse(readFileSync(here('../names.json'), 'utf8'));
if (!Array.isArray(names) || names.some((name) => typeof name !== 'string')) {
  throw new Error('names.json must be a list of icon names');
}
const sorted = [...names].sort();
if (sorted.some((name, index) => name !== names[index] || name === sorted[index + 1])) {
  throw new Error('names.json must be sorted and without duplicates');
}

function shapes(weight, name) {
  let svg;
  try {
    svg = readFileSync(drawing(weight, name), 'utf8');
  } catch {
    throw new Error(`Unknown Phosphor icon "${name}" (no ${weight} drawing)`);
  }
  if (!svg.includes('viewBox="0 0 256 256"')) {
    throw new Error(`${name} ${weight}: viewBox is not 256`);
  }
  const tags = [...svg.matchAll(/<(?!svg|\/svg)([a-z]+)\b[^>]*>/g)];
  const result = tags.map(([tag, element]) => {
    if (element !== 'path') throw new Error(`${name} ${weight}: <${element}> is not supported`);
    const d = tag.match(/ d="([^"]+)"/)?.[1];
    const opacity = tag.match(/ opacity="([^"]+)"/)?.[1];
    if (!d) throw new Error(`${name} ${weight}: path without data`);
    return opacity ? { d, opacity: Number(opacity) } : { d };
  });
  if (result.length === 0) throw new Error(`${name} ${weight}: no paths`);
  return result;
}

const body = names
  .map((name) => {
    const weights = WEIGHTS.map(
      (weight) => `    ${weight}: ${JSON.stringify(shapes(weight, name))},`,
    ).join('\n');
    return `  '${name}': {\n${weights}\n  },`;
  })
  .join('\n');

const output = `export type IconShape = { readonly d: string; readonly opacity?: number };
export type IconWeight = 'regular' | 'fill' | 'duotone';

export const ICONS = {
${body}
} as const satisfies Record<string, Record<IconWeight, readonly IconShape[]>>;

export type IconName = keyof typeof ICONS;
`;

const target = here('../src/paths.ts');
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== output) {
    console.error('paths.ts is out of date: run npm run generate -w @eparadar/icons');
    process.exit(1);
  }
} else {
  writeFileSync(target, output);
}
