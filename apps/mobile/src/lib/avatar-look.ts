import { AvatarPalette } from '@eparadar/theme/colors';

export function avatarInitial(name: string): string {
  return Array.from(name.trim())[0]?.toUpperCase() ?? '?';
}

export function avatarFill(name: string): string {
  let hash = 0;
  for (const char of name.trim() || '?') hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AvatarPalette[hash % AvatarPalette.length];
}
