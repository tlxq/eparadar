const ROOT = [
  'index',
  '(auth)',
  '(tabs)',
  'cars/[id]/index',
  'cars/[id]/edit',
  'post/[id]',
  'person/[id]',
  'meetups/index',
  'meetups/[id]',
  'settings',
  'delete-account',
  'age',
  'age-refused',
  'privacy',
  'terms',
  'community',
  'onboarding',
  'admin',
];

const TABS = ['feed', 'karta', 'friends', 'profile'];

const AUTH = ['start', 'login', 'sign-up', 'forgot-password', 'check-email'];

export const WEB_ROUTES = {
  root: new Set(ROOT),
  tabs: new Set(TABS),
  auth: new Set(AUTH),
};

export type WebNavigator = keyof typeof WEB_ROUTES;

export function onWeb(navigator: WebNavigator, routeName: string): boolean {
  return WEB_ROUTES[navigator].has(routeName);
}
