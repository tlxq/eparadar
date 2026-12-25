const ROOT = [
  'index',
  '(auth)',
  '(tabs)',
  'cars/new',
  'cars/[id]/index',
  'cars/[id]/edit',
  'post/new',
  'post/[id]',
  'person/[id]',
  'chat/[id]',
  'chat/new',
  'group/[id]',
  'group/add-members',
  'meetups/index',
  'meetups/[id]',
  'meetups/create',
  'meetups/edit',
  'friends/add',
  'friends/scan',
  'u/[username]',
  'blocked',
  'change-password',
  'change-email',
  'settings',
  'delete-account',
  'age',
  'age-refused',
  'privacy',
  'terms',
  'community',
  'onboarding',
  'admin',
  '+not-found',
];

const TABS = ['feed', 'chat', 'karta', 'friends', 'profile'];

const AUTH = ['start', 'login', 'sign-up', 'forgot-password', 'check-email'];

const SETUP = ['onboarding', 'age', 'age-refused'];

export const WEB_ROUTES = {
  root: new Set(ROOT),
  tabs: new Set(TABS),
  auth: new Set(AUTH),
  setup: new Set(SETUP),
};

export type WebNavigator = keyof typeof WEB_ROUTES;

export function onWeb(navigator: WebNavigator, routeName: string): boolean {
  return WEB_ROUTES[navigator].has(routeName);
}
