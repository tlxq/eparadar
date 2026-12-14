import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Colors } from '../src/colors.ts';

const BACKGROUND = Colors.dark.background;
const DEV_BACKGROUND = '#0B2A14';
const ORANGE = Colors.dark.brand;
const ORANGE_ON_WHITE = Colors.light.brandOnSurface;
const TEXT = Colors.dark.text;
const IN_NOTIFICATION = 0.84;
const IN_TILE = 0.66;
const IN_ADAPTIVE = 0.44;

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const mobile = (name) => here(`../../../apps/mobile/assets/images/${name}`);
const web = (name) => here(`../../../apps/web/public/${name}`);
const read = (name) => readFileSync(here(`../assets/${name}`), 'utf8').trim();
const inner = (svg) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const paint = (markup, color) => markup.replaceAll('currentColor', color);

const mark = inner(read('mark.svg'));
const small = inner(read('mark-small.svg'));
const wordmark = read('wordmark.svg');
const [, , wordmarkWidth, wordmarkHeight] = wordmark
  .match(/viewBox="([^"]+)"/)[1]
  .split(' ')
  .map(Number);

const square = (body, { scale = 1, background, radius = 0, size } = {}) => {
  const offset = 50 - 50 * scale;
  const dimensions = size ? ` width="${size}" height="${size}"` : '';
  const tile = background
    ? `<rect width="100" height="100" rx="${radius}" fill="${background}"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${dimensions}>${tile}<g transform="translate(${offset} ${offset}) scale(${scale})">${body}</g></svg>`;
};

const icon = (body, background, radius = 0) =>
  square(paint(body, ORANGE), { scale: IN_TILE, background, radius });

const png = (source, size, path) =>
  sharp(Buffer.from(source), { density: (72 * size) / 100 })
    .resize(size, size)
    .png()
    .toFile(path);

const write = (path, content) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content + '\n');
};

const featureGraphic = () => {
  const width = 640;
  const height = (width * wordmarkHeight) / wordmarkWidth;
  const placed = wordmark
    .replace(
      '<svg ',
      `<svg x="${(1024 - width) / 2}" y="${(500 - height) / 2}" width="${width}" height="${height}" `,
    )
    .replaceAll('currentColor', TEXT);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500"><rect width="1024" height="500" fill="${BACKGROUND}"/>${placed}</svg>`;
};

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>path{stroke:${ORANGE_ON_WHITE}}@media (prefers-color-scheme:dark){path{stroke:${ORANGE}}}</style>${small}</svg>`;

const flat = (color) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${color}"/></svg>`;

await Promise.all([
  png(icon(mark, BACKGROUND), 1024, mobile('icon.png')),
  png(icon(mark, DEV_BACKGROUND), 1024, mobile('dev/icon.png')),
  png(icon(small, BACKGROUND, 22.37), 48, mobile('favicon.png')),
  png(flat(BACKGROUND), 1024, mobile('android-icon-background.png')),
  png(flat(DEV_BACKGROUND), 1024, mobile('dev/android-icon-background.png')),
  png(
    square(paint(mark, ORANGE), { scale: IN_ADAPTIVE }),
    1024,
    mobile('android-icon-foreground.png'),
  ),
  png(
    square(paint(mark, '#FFFFFF'), { scale: IN_ADAPTIVE }),
    1024,
    mobile('android-icon-monochrome.png'),
  ),
  png(square(paint(mark, ORANGE), { scale: IN_TILE }), 1024, mobile('splash-icon.png')),
  png(
    square(paint(small, '#FFFFFF'), { scale: IN_NOTIFICATION }),
    96,
    mobile('notification-icon.png'),
  ),
  sharp(Buffer.from(featureGraphic()))
    .png()
    .toFile(here('../../../docs/assets/feature-graphic.png')),
]);

write(
  here('../../../apps/mobile/assets/expo.icon/Assets/eparadar-icon.svg'),
  square(paint(mark, ORANGE), { scale: IN_TILE, size: 1024 }),
);
write(web('favicon.svg'), favicon);
write(web('wordmark.svg'), wordmark.replaceAll('currentColor', TEXT));
write(
  here('../../../apps/mobile/src/components/wordmark-xml.ts'),
  `export const WORDMARK_XML =\n  '${wordmark.replace(ORANGE, '{brand}').replace(' role="img" aria-label="epaRadar"', '')}';\nexport const WORDMARK_RATIO = ${wordmarkWidth / wordmarkHeight};`,
);

console.log('Icons written');
