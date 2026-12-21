export const NIGHT_DRIVE = {
  width: 540,
  height: 960,
  seconds: 8,
  clipSeconds: 83 / 24,
  step: 0.25,
  lampGap: 0.348,
  lampRadius: 0.04,
} as const;

const LEFT_LAMP: readonly (readonly [number, number])[] = [
  [0.33, 0.423],
  [0.333, 0.424],
  [0.339, 0.425],
  [0.346, 0.425],
  [0.354, 0.426],
  [0.361, 0.427],
  [0.369, 0.427],
  [0.374, 0.428],
  [0.38, 0.429],
  [0.383, 0.43],
  [0.389, 0.433],
  [0.389, 0.433],
  [0.389, 0.435],
  [0.389, 0.438],
  [0.389, 0.441],
];

export type Point = { x: number; y: number };

const EASE = NIGHT_DRIVE.seconds / 2 - NIGHT_DRIVE.clipSeconds;

function easeIn(time: number): number {
  return time / 2 - (EASE / (2 * Math.PI)) * Math.sin((Math.PI * time) / EASE);
}

function forward(time: number): number {
  const half = NIGHT_DRIVE.seconds / 2;
  if (time < EASE) return easeIn(time);
  if (time > half - EASE) return NIGHT_DRIVE.clipSeconds - easeIn(half - time);
  return EASE / 2 + time - EASE;
}

export function clipTime(seconds: number): number {
  const time = ((seconds % NIGHT_DRIVE.seconds) + NIGHT_DRIVE.seconds) % NIGHT_DRIVE.seconds;
  return time <= NIGHT_DRIVE.seconds / 2 ? forward(time) : forward(NIGHT_DRIVE.seconds - time);
}

export function headlightsAt(seconds: number): [Point, Point] {
  const position = clipTime(seconds) / NIGHT_DRIVE.step;
  const index = Math.min(Math.floor(position), LEFT_LAMP.length - 2);
  const [x0, y0] = LEFT_LAMP[index];
  const [x1, y1] = LEFT_LAMP[index + 1];
  const mix = position - index;
  const left = { x: x0 + (x1 - x0) * mix, y: y0 + (y1 - y0) * mix };
  return [left, { x: left.x + NIGHT_DRIVE.lampGap, y: left.y }];
}

export function coverPoint(point: Point, width: number, height: number): Point {
  const scale = Math.max(width / NIGHT_DRIVE.width, height / NIGHT_DRIVE.height);
  const shownWidth = NIGHT_DRIVE.width * scale;
  const shownHeight = NIGHT_DRIVE.height * scale;
  return {
    x: (width - shownWidth) / 2 + point.x * shownWidth,
    y: (height - shownHeight) / 2 + point.y * shownHeight,
  };
}

export function lampRadius(width: number, height: number): number {
  const scale = Math.max(width / NIGHT_DRIVE.width, height / NIGHT_DRIVE.height);
  return NIGHT_DRIVE.lampRadius * NIGHT_DRIVE.width * scale;
}
