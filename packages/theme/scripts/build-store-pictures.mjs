import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';

const require = createRequire(import.meta.url);
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const fonts = dirname(require.resolve('@expo-google-fonts/inter/package.json'));

const SCREENS = [
  ['karta', 'Kompisarna på kartan'],
  ['flode', 'Se vad gänget hittar på'],
  ['traff', 'Bestäm träff direkt'],
  ['chatt', 'Chatta med kompisarna'],
  ['karta-spoklage', 'Spökläge när du vill'],
  ['epa', 'Visa upp din EPA'],
];

const WIDTH = 1080;
const HEIGHT = 1920;
const BACKGROUND = '#0B0E14';
const GLOW = '#151B28';
const BEZEL = '#232833';
const TEXT = '#F4F6F9';
const STATUS_BAR = 100;
const SCREEN_WIDTH = 680;
const BORDER = 20;
const RADIUS = 60;
const PHONE_TOP = 330;

const [source, out = here('../../../docs/assets/store')] = process.argv.slice(2);
if (!source) {
  console.error('Usage: build-store-pictures.mjs <pictures-dark folder> [out folder]');
  process.exit(1);
}
mkdirSync(out, { recursive: true });

const backdrop = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}"><defs><radialGradient id="g" cx="50%" cy="30%" r="70%"><stop offset="0" stop-color="${GLOW}"/><stop offset="1" stop-color="${BACKGROUND}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;

const rounded = (width, height, radius, fill = '#fff') =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" rx="${radius}" fill="${fill}"/></svg>`,
  );

async function screen(name) {
  const file = join(source, `${name}.png`);
  const { width, height } = await sharp(file).metadata();
  const cropped = await sharp(file)
    .extract({ left: 0, top: STATUS_BAR, width, height: height - STATUS_BAR })
    .resize({ width: SCREEN_WIDTH })
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = cropped.info;
  const inner = RADIUS - BORDER;
  return sharp(cropped.data)
    .composite([{ input: rounded(w, h, inner), blend: 'dest-in' }])
    .png()
    .toBuffer();
}

async function headline(text) {
  return sharp({
    text: {
      text: `<span foreground="${TEXT}">${text}</span>`,
      font: 'Inter ExtraBold 68',
      fontfile: join(fonts, '800ExtraBold/Inter_800ExtraBold.ttf'),
      width: WIDTH - 160,
      align: 'center',
      dpi: 72,
      rgba: true,
      wrap: 'word',
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
}

for (const [index, [name, title]] of SCREENS.entries()) {
  const shot = await screen(name);
  const { height: shotHeight } = await sharp(shot).metadata();
  const phoneWidth = SCREEN_WIDTH + BORDER * 2;
  const phoneLeft = (WIDTH - phoneWidth) / 2;
  const text = await headline(title);
  const textTop = Math.round((PHONE_TOP - text.info.height) / 2);
  await sharp(Buffer.from(backdrop))
    .composite([
      { input: text.data, left: Math.round((WIDTH - text.info.width) / 2), top: textTop },
      {
        input: rounded(phoneWidth, shotHeight + BORDER * 2, RADIUS, BEZEL),
        left: phoneLeft,
        top: PHONE_TOP,
      },
      { input: shot, left: phoneLeft + BORDER, top: PHONE_TOP + BORDER },
    ])
    .removeAlpha()
    .png()
    .toFile(join(out, `${index + 1}-${name}.png`));
}

console.log(`Store pictures written to ${out}`);
