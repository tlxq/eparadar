import { useSignedUrl } from '@/hooks/use-signed-url';
import { storagePathFromPublicUrl } from '@/lib/storage';

export function useCarPhotoUrl(photoUrl: string | null | undefined): string | null {
  const path = storagePathFromPublicUrl('car-photos', photoUrl ?? null);
  const { data } = useSignedUrl('car-photos', path);
  return path ? (data ?? null) : (photoUrl ?? null);
}
