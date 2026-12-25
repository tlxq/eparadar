type Size = { width: number; height: number };

export function clamp(value: number, limit: number) {
  'worklet';
  return Math.min(limit, Math.max(-limit, value));
}

export function fitted(ratio: number, screen: Size): Size {
  'worklet';
  return ratio >= screen.width / screen.height
    ? { width: screen.width, height: screen.width / ratio }
    : { width: screen.height * ratio, height: screen.height };
}

export function edges(ratio: number, screen: Size, scale: number) {
  'worklet';
  const photo = fitted(ratio, screen);
  return {
    x: Math.max(0, (photo.width * scale - screen.width) / 2),
    y: Math.max(0, (photo.height * scale - screen.height) / 2),
  };
}

export function zoomAround(offset: number, finger: number, growth: number) {
  'worklet';
  return finger + (offset - finger) * growth;
}

export function covering(frame: Size, photo: Size) {
  'worklet';
  return Math.max(frame.width / photo.width, frame.height / photo.height);
}
