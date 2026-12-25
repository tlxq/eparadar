import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { NotificationItem } from '@/features/notifications/api';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (href: unknown) => mockPush(href),
    navigate: (href: unknown) => mockNavigate(href),
  },
}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'me' }));
const mockToast = jest.fn();
jest.mock('@/hooks/use-query-error-toast', () => ({
  useQueryErrorToast: (isError: boolean, message: string) => mockToast(isError, message),
}));

const mockPage = jest.fn<(cursor: unknown) => Promise<NotificationItem[]>>();
const mockSeenUntil = jest.fn<() => Promise<string | null>>();
const mockMark = jest.fn<() => Promise<void>>();
jest.mock('@/features/notifications/api', () => ({
  NOTIFICATIONS_PAGE_SIZE: 2,
  fetchNotifications: (cursor: unknown) => mockPage(cursor),
  fetchNotificationsSeenUntil: () => mockSeenUntil(),
  markNotificationsSeen: () => mockMark(),
  fetchHasNewNotifications: async () => false,
}));

import NotificationsScreen from '@/app/notifications';
import { QueryWrapper } from '@/test-utils/query-client';

const MIN = 60_000;
const HIDDEN = { includeHiddenElements: true };

function row(text: string) {
  return screen.findByLabelText(new RegExp(`^(Ny: )?${text}, `));
}

function item(
  id: string,
  kind: NotificationItem['kind'],
  patch: Partial<NotificationItem> = {},
  minutesAgo = 5,
): NotificationItem {
  return {
    id,
    kind,
    createdAt: new Date(Date.now() - minutesAgo * MIN).toISOString(),
    actor: { id: 'kim', display_name: 'Kim', avatar_url: null },
    actorId: 'kim',
    postId: 'p1',
    meetupId: 'm1',
    ...patch,
  };
}

function open() {
  return render(<NotificationsScreen />, { wrapper: QueryWrapper });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockPage.mockReset();
  mockSeenUntil.mockResolvedValue(new Date(Date.now() + MIN).toISOString());
  mockMark.mockResolvedValue(undefined);
});

describe('the notification list rows', () => {
  const cases: [NotificationItem['kind'], string, string][] = [
    ['friend_request', 'Kim vill bli polare med dig', '/friends'],
    ['friend_accepted', 'Kim blev polare med dig', '/person/kim'],
    ['post_comment', 'Kim kommenterade ditt inlägg', '/post/p1'],
    ['post_reaction', 'Kim reagerade på ditt inlägg', '/post/p1'],
    ['meetup_interest', 'Kim vill med på ditt häng', '/meetups/m1'],
    ['meetup_invite', 'Kim bjöd in dig till ett häng', '/meetups/m1'],
  ];

  it.each(cases)('%s reads right and opens its target', async (kind, text, to) => {
    mockPage.mockResolvedValue([item('n1', kind)]);
    await open();
    const pressed = await row(text);
    await fireEvent.press(pressed);
    expect(mockPush).toHaveBeenCalledWith(to);
  });

  it('shows Någon when the person is gone, and opens the friends list for an accepted request', async () => {
    mockPage.mockResolvedValue([item('n1', 'friend_accepted', { actor: null })]);
    await open();
    await fireEvent.press(await row('Någon blev polare med dig'));
    expect(mockPush).toHaveBeenCalledWith('/friends');
  });

  it('keeps a long name to three lines at most', async () => {
    const name = 'Alexandra-Maria Gustafsson-Lindqvist von Essen'.repeat(3);
    mockPage.mockResolvedValue([
      item('n1', 'post_reaction', { actor: { id: 'a', display_name: name, avatar_url: null } }),
    ]);
    await open();
    const text = await screen.findByText(`${name} reagerade på ditt inlägg`, HIDDEN);
    expect(text.props.numberOfLines).toBe(3);
  });

  it('marks only what came after the last visit as new', async () => {
    mockSeenUntil.mockResolvedValue(new Date(Date.now() - 30 * MIN).toISOString());
    mockPage.mockResolvedValue([
      item('n1', 'post_reaction', {}, 5),
      item('n2', 'post_comment', {}, 120),
    ]);
    await open();
    await row('Kim reagerade på ditt inlägg');
    await waitFor(() => expect(screen.getAllByText('Ny', HIDDEN)).toHaveLength(1));
    expect(screen.getByLabelText(/^Ny: Kim reagerade på ditt inlägg/)).toBeTruthy();
    expect(screen.getByLabelText(/^Kim kommenterade ditt inlägg, /)).toBeTruthy();
  });
});

describe('the notification list screen', () => {
  it('shows the empty state', async () => {
    mockPage.mockResolvedValue([]);
    await open();
    expect(await screen.findByText('Inga aviseringar')).toBeTruthy();
  });

  it('shows a skeleton while loading', async () => {
    mockPage.mockReturnValue(new Promise(() => undefined));
    await open();
    expect(screen.queryByText('Inga aviseringar')).toBeNull();
    expect(screen.queryByText('Testa igen')).toBeNull();
  });

  it('shows an error with a retry that asks again', async () => {
    mockPage.mockRejectedValueOnce(new Error('offline'));
    await open();
    const retry = await screen.findByText('Testa igen');
    mockPage.mockResolvedValue([item('n1', 'post_reaction')]);
    await fireEvent.press(retry);
    expect(await row('Kim reagerade på ditt inlägg')).toBeTruthy();
  });

  it('marks everything seen when it opens, and not before the list has loaded', async () => {
    let resolve: (rows: NotificationItem[]) => void = () => undefined;
    mockPage.mockReturnValue(new Promise((done) => (resolve = done)));
    await open();
    await waitFor(() => expect(mockSeenUntil).toHaveBeenCalled());
    expect(mockMark).not.toHaveBeenCalled();
    await act(async () => resolve([item('n1', 'post_reaction')]));
    await waitFor(() => expect(mockMark).toHaveBeenCalledTimes(1));
  });

  it('does not mark anything seen when the list fails to load', async () => {
    mockPage.mockRejectedValue(new Error('offline'));
    await open();
    await screen.findByText('Testa igen');
    expect(mockMark).not.toHaveBeenCalled();
  });

  it('loads more at the end, until a short page', async () => {
    mockPage
      .mockResolvedValueOnce([
        item('n3', 'post_reaction', {}, 5),
        item('n2', 'post_comment', {}, 6),
      ])
      .mockResolvedValueOnce([item('n1', 'friend_request', {}, 7)]);
    await open();
    const list = await row('Kim kommenterade ditt inlägg');
    const scroller = screen.getByTestId('notifications-list');
    expect(list).toBeTruthy();
    await fireEvent(scroller, 'endReached');
    expect(await row('Kim vill bli polare med dig')).toBeTruthy();
    expect(mockPage).toHaveBeenCalledTimes(2);
    await fireEvent(scroller, 'endReached');
    expect(mockPage).toHaveBeenCalledTimes(2);
  });

  it('asks again on pull to refresh', async () => {
    mockPage.mockResolvedValue([item('n1', 'post_reaction')]);
    await open();
    await row('Kim reagerade på ditt inlägg');
    const scroller = screen.getByTestId('notifications-list');
    await act(async () => {
      scroller.props.refreshControl.props.onRefresh();
    });
    await waitFor(() => expect(mockPage).toHaveBeenCalledTimes(2));
  });
});
