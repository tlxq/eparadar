import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Linking, StyleSheet } from 'react-native';

import { AppOnly } from '@/components/app-only';
import { WebFrame } from '@/components/web-frame';
import { t } from '@/i18n';
import { WEBSITE_URL } from '@/lib/app-version';
import { useAuthStore } from '@/store/auth';

const mockNavigate = jest.fn();
let mockPath = '/profile';

jest.mock('expo-router', () => ({
  router: { navigate: (...args: unknown[]) => mockNavigate(...args) },
  usePathname: () => mockPath,
  Link: ({ href, children }: { href: string; children: ReactElement }) =>
    jest
      .requireActual<typeof import('react')>('react')
      .cloneElement(children as ReactElement<{ href: string }>, { href }),
}));

jest.mock('expo-image', () => ({ Image: () => null }));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: { children: unknown }) => children,
}));
const mockSignOut = jest.fn();

function signIn(signedIn: boolean) {
  useAuthStore.setState({ session: signedIn ? ({} as never) : null });
}

describe('WebFrame brand', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPath = '/profile';
  });

  it('links to the website when signed out', async () => {
    signIn(false);
    const view = await render(<WebFrame onSignOut={mockSignOut}>{null}</WebFrame>);
    expect(view.getByLabelText(t('web.toWebsite')).props.href).toBe(WEBSITE_URL);
  });

  it('links to the profile when signed in', async () => {
    signIn(true);
    const view = await render(<WebFrame onSignOut={mockSignOut}>{null}</WebFrame>);
    expect(view.getByLabelText(t('web.home')).props.href).toBe('/profile');
  });
});

describe('AppOnly back button', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('opens the website when signed out', async () => {
    signIn(false);
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const view = await render(<AppOnly />);
    await fireEvent.press(view.getByText(t('web.toWebsite')));
    expect(open).toHaveBeenCalledWith(WEBSITE_URL);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('goes to the profile when signed in', async () => {
    signIn(true);
    const view = await render(<AppOnly />);
    await fireEvent.press(view.getByText(t('web.home')));
    expect(mockNavigate).toHaveBeenCalledWith('/profile');
  });
});

describe('WebFrame column', () => {
  async function columnWidth() {
    const view = await render(<WebFrame onSignOut={mockSignOut}>{null}</WebFrame>);
    return StyleSheet.flatten(view.getByTestId('web-column').props.style).maxWidth;
  }

  it('widens for the signed-out sign-in screens', async () => {
    signIn(false);
    mockPath = '/start';
    const auth = await columnWidth();
    mockPath = '/privacy';
    expect(auth).toBeGreaterThan(await columnWidth());
  });

  it('stays narrow once signed in', async () => {
    signIn(true);
    mockPath = '/start';
    const start = await columnWidth();
    mockPath = '/profile';
    expect(start).toBe(await columnWidth());
  });
});

describe('WebFrame menu', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    signIn(true);
  });

  it('opens Polare from the menu', async () => {
    const view = await render(<WebFrame onSignOut={mockSignOut}>{null}</WebFrame>);
    await fireEvent.press(view.getByText(t('words.friends')));
    expect(mockNavigate).toHaveBeenCalledWith('/friends');
  });

  it('counts waiting friend requests on Polare', async () => {
    const view = await render(
      <WebFrame friendRequests={2} onSignOut={mockSignOut}>
        {null}
      </WebFrame>,
    );
    expect(view.getByLabelText(t('tabs.friendsBadge', { count: 2 }))).toBeTruthy();
  });

  it('counts unread chats on Chatt', async () => {
    const view = await render(
      <WebFrame unreadChats={3} onSignOut={mockSignOut}>
        {null}
      </WebFrame>,
    );
    expect(view.getByLabelText(t('tabs.chatBadge', { count: 3 }))).toBeTruthy();
  });

  it.each(['/onboarding', '/age', '/age-refused'])('hides the menu on %s', async (path) => {
    mockPath = path;
    const view = await render(<WebFrame onSignOut={mockSignOut}>{null}</WebFrame>);
    expect(view.queryByText(t('words.friends'))).toBeNull();
  });
});
