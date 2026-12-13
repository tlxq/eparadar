import { router, type Href } from 'expo-router';

export function goBackOr(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function dismissOr(fallback: Href) {
  if (router.canDismiss()) router.dismiss();
  else router.replace(fallback);
}
