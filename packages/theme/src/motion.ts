export const Duration = {
  fast: 150,
  base: 200,
  slow: 250,
} as const;

export const Easing = {
  standard: [0.2, 0, 0, 1],
  enter: [0, 0, 0, 1],
  exit: [0.4, 0, 1, 1],
} as const;

export const Spring = {
  damping: 28,
  stiffness: 260,
  mass: 1,
  overshootClamping: true,
} as const;

export const ReducedFade = {
  duration: Duration.fast,
  easing: Easing.standard,
} as const;
