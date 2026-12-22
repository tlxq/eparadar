import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const BACKGROUND = '#0B0E14';
const STROKE = '#FF8A3D';
const TRIANGLE = 'M57.6 24L80.4 63M72.8 76L27.2 76M19.6 63L42.4 24';

const svg = (size, rounded) => {
  const radius = rounded ? 22 : 0;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">` +
      `<rect width="100" height="100" rx="${radius}" fill="${BACKGROUND}"/>` +
      `<g transform="translate(15 13) scale(0.7)"><path fill="none" stroke="${STROKE}" stroke-width="17" stroke-linecap="round" d="${TRIANGLE}"/></g>` +
      `</svg>`,
  );
};

const png = (size, rounded) => sharp(svg(size, rounded)).png().toBuffer();

const ico = (image) => {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(32, 6);
  header.writeUInt8(32, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(image.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, image]);
};

const out = (file) => fileURLToPath(new URL(`../public/${file}`, import.meta.url));

writeFileSync(out('apple-touch-icon.png'), await png(180, false));
writeFileSync(out('favicon.ico'), ico(await png(32, true)));
for (const size of [192, 512]) writeFileSync(out(`icon-${size}.png`), await png(size, false));
console.log('Wrote public/apple-touch-icon.png, public/favicon.ico and public/icon-{192,512}.png');
