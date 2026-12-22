import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 630;
const WORD = 110;
const WORD_TOP = 270;
const LINE_GAP = 36;
const SHEEN = ['#FFFFFF', '#E6EAF0', '#AEB7C4'];
const LINE = '#D2D8E2';

const FONT_URL =
  'https://github.com/google/fonts/raw/main/ofl/familjengrotesk/FamiljenGrotesk%5Bwght%5D.ttf';
const fontDir = fileURLToPath(new URL('../node_modules/.cache/og-fonts/', import.meta.url));
const fontPath = `${fontDir}FamiljenGrotesk.ttf`;

const photoPath = fileURLToPath(new URL('../src/assets/look/hero.webp', import.meta.url));
const SIGN = { centre: 1272, top: 876, height: 176 };
const wordmarkPath = fileURLToPath(new URL('../public/wordmark.svg', import.meta.url));
const CARDS = [
  { file: 'og-image.jpg', line: 'Mer än bara en triangel' },
  { file: 'og-image-en.jpg', line: 'More than just a triangle' },
  { file: 'og-image-u.jpg', line: 'Bli polare' },
];

if (!existsSync(fontPath)) {
  const response = await fetch(FONT_URL);
  if (!response.ok) throw new Error(`Font download failed: ${response.status}`);
  mkdirSync(fontDir, { recursive: true });
  writeFileSync(fontPath, Buffer.from(await response.arrayBuffer()));
}

const wordmark = readFileSync(wordmarkPath, 'utf8');
const [, , viewWidth, viewHeight] = wordmark
  .match(/viewBox="([^"]+)"/)[1]
  .split(' ')
  .map(Number);
const [letters, triangle] = [...wordmark.matchAll(/<path\b[^>]*\/>/g)].map((m) => m[0]);
const triangleXs = triangle
  .match(/\sd="([^"]+)"/)[1]
  .match(/[\d.]+ [\d.]+/g)
  .map((pair) => Number(pair.split(' ')[0]));
const triangleCentre = (Math.min(...triangleXs) + Math.max(...triangleXs)) / 2;

const unit = WORD / viewHeight;
const wordWidth = viewWidth * unit;
const wordLeft = (WIDTH - wordWidth) / 2;
const scale = WORD / SIGN.height;
const { width: photoWidth } = await sharp(photoPath).metadata();
const photo = await sharp(photoPath)
  .resize(Math.round(photoWidth * scale))
  .extract({
    left: Math.round(SIGN.centre * scale - (wordLeft + triangleCentre * unit)),
    top: Math.round(SIGN.top * scale - WORD_TOP),
    width: WIDTH,
    height: HEIGHT,
  })
  .toBuffer();

const shadow = (blur, opacity) =>
  `<filter id="shadow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="${blur}"/><feOffset dy="4"/><feComponentTransfer><feFuncA type="linear" slope="${opacity}"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

const word = `<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>${shadow(14, 0.75)}<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SHEEN[0]}"/><stop offset=".55" stop-color="${SHEEN[1]}"/><stop offset="1" stop-color="${SHEEN[2]}"/></linearGradient></defs>
  <g filter="url(#shadow)"><svg x="${wordLeft}" y="${WORD_TOP}" width="${wordWidth}" height="${WORD}" viewBox="0 0 ${viewWidth} ${viewHeight}">${letters.replace(/fill="[^"]*"/, 'fill="url(#sheen)"')}</svg></g>
</svg>`;

const withShadow = (png) =>
  Buffer.from(`<svg width="${png.info.width + 40}" height="${png.info.height + 40}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <defs>${shadow(8, 0.8)}</defs>
  <image x="20" y="20" width="${png.info.width}" height="${png.info.height}" xlink:href="data:image/png;base64,${png.data.toString('base64')}" filter="url(#shadow)"/>
</svg>`);

for (const card of CARDS) {
  const outputPath = fileURLToPath(new URL(`../public/${card.file}`, import.meta.url));
  const line = await sharp({
    text: {
      text: `<span foreground="${LINE}">${card.line}</span>`,
      font: 'Familjen Grotesk Bold 44',
      fontfile: fontPath,
      dpi: 72,
      rgba: true,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
  await sharp(photo)
    .composite([
      { input: Buffer.from(word) },
      {
        input: withShadow(line),
        left: Math.round((WIDTH - line.info.width) / 2) - 20,
        top: WORD_TOP + WORD + LINE_GAP - 20,
      },
    ])
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(outputPath);

  console.log(`Wrote ${outputPath}`);
}
