export const NIGHT_DRIVE = {
  width: 540,
  height: 960,
  seconds: 8,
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
  [0.387, 0.442],
  [0.387, 0.444],
  [0.387, 0.446],
  [0.385, 0.447],
  [0.383, 0.448],
  [0.383, 0.449],
  [0.381, 0.45],
  [0.381, 0.45],
  [0.38, 0.451],
  [0.38, 0.451],
  [0.38, 0.451],
  [0.378, 0.451],
  [0.374, 0.451],
  [0.37, 0.45],
  [0.367, 0.448],
  [0.361, 0.446],
  [0.357, 0.444],
];

export type Point = { x: number; y: number };

export function headlightsAt(seconds: number): [Point, Point] {
  const time = ((seconds % NIGHT_DRIVE.seconds) + NIGHT_DRIVE.seconds) % NIGHT_DRIVE.seconds;
  const position = time / NIGHT_DRIVE.step;
  const index = Math.floor(position);
  const [x0, y0] = LEFT_LAMP[index % LEFT_LAMP.length];
  const [x1, y1] = LEFT_LAMP[(index + 1) % LEFT_LAMP.length];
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
