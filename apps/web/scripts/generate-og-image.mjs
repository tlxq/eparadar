import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 630;
const PAD = 72;
const LOGO = 36;
const CROP = { left: 0, top: 400, width: 2000, height: 1050 };
const FG = '#F4F6F9';

const FONT_URL =
  'https://github.com/google/fonts/raw/main/ofl/barlowsemicondensed/BarlowSemiCondensed-Bold.ttf';
const fontDir = fileURLToPath(new URL('../node_modules/.cache/og-fonts/', import.meta.url));
const fontPath = `${fontDir}BarlowSemiCondensed-Bold.ttf`;

const photoPath = fileURLToPath(new URL('../src/assets/look/hero.webp', import.meta.url));
const wordmarkPath = fileURLToPath(new URL('../public/wordmark.svg', import.meta.url));
const CARDS = [
  { file: 'og-image.jpg', lines: ['Mer än bara', 'en triangel'] },
  { file: 'og-image-en.jpg', lines: ['More than just', 'a triangle'] },
];

if (!existsSync(fontPath)) {
  const response = await fetch(FONT_URL);
  if (!response.ok) throw new Error(`Font download failed: ${response.status}`);
  mkdirSync(fontDir, { recursive: true });
  writeFileSync(fontPath, Buffer.from(await response.arrayBuffer()));
}

const line = (value, color) =>
  sharp({
    text: {
      text: `<span foreground="${color}">${value}</span>`,
      font: 'Barlow Semi Condensed, Bold 96',
      fontfile: fontPath,
      dpi: 72,
      rgba: true,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });

const wordmark = readFileSync(wordmarkPath, 'utf8');
const [, , logoWidth, logoHeight] = wordmark
  .match(/viewBox="([^"]+)"/)[1]
  .split(' ')
  .map(Number);
const logo = wordmark.replace(
  '<svg ',
  `<svg x="${PAD}" y="${PAD}" width="${(LOGO * logoWidth) / logoHeight}" height="${LOGO}" `,
);

const overlay = `
<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#04060a" stop-opacity="0.9" />
      <stop offset="45%" stop-color="#04060a" stop-opacity="0.55" />
      <stop offset="75%" stop-color="#04060a" stop-opacity="0" />
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#g)" />
  ${logo}
</svg>
`;

const photo = await sharp(photoPath).extract(CROP).resize(WIDTH, HEIGHT).toBuffer();

for (const card of CARDS) {
  const outputPath = fileURLToPath(new URL(`../public/${card.file}`, import.meta.url));
  const first = await line(card.lines[0], FG);
  const second = await line(card.lines[1], '#9AA4B5');
  const top = HEIGHT - PAD - first.info.height - second.info.height;
  await sharp(photo)
    .composite([
      { input: Buffer.from(overlay) },
      { input: first.data, left: PAD, top },
      { input: second.data, left: PAD, top: top + first.info.height },
    ])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(outputPath);

  console.log(`Wrote ${outputPath}`);
}
