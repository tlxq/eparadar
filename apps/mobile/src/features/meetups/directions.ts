import { Platform } from 'react-native';

export function directionsUrl(lat: number, lng: number, label: string): string {
  if (Platform.OS === 'ios') return `https://maps.apple.com/?daddr=${lat},${lng}`;
  if (Platform.OS === 'android') return `geo:0,0?q=${lat},${lng}(${encodeURIComponent(label)})`;
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
