export const LgfSign = {
  viewBox: '0 0 100 100',
  hexagon: '37.24,8.43 62.76,8.43 98,69.47 85.24,91.57 14.76,91.57 2,69.47',
  triangle: '50,8.43 91.62,80.52 8.38,80.52',
  red: '#E3202A',
  orange: '#F47A20',
  glint: '#FFFFFF',
} as const;

export const LgfSilhouette = `M${LgfSign.hexagon.replaceAll(' ', 'L')}Z M${LgfSign.triangle.replaceAll(' ', 'L')}Z`;

export const LgfSweep = {
  durationMs: 1200,
  from: -60,
  distance: 190,
  width: 40,
  skew: -20,
  easing: [0.42, 0, 0.58, 1],
} as const;
