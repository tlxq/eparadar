import { Image } from 'expo-image';

export function clearImageCaches() {
  void Image.clearDiskCache();
  void Image.clearMemoryCache();
}
