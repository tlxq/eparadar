import * as Location from 'expo-location';

export const POSITION_TIMEOUT_MS = 10_000;

export async function currentPosition(): Promise<Location.LocationObject | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), POSITION_TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      timeUp,
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
