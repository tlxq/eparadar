import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import { FriendsRow } from '@/features/map/components/friends-row';
import { buildMapHtml } from '@/features/map/map-html';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'dark' }));
jest.mock('@/hooks/use-signed-url', () => ({ useSignedUrl: () => ({ data: null }) }));

const HOUR = 60 * 60 * 1000;

function friend(id: string, label: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    lat: 59,
    lng: 18,
    label,
    initial: label[0],
    fill: '#000000',
    avatarUrl: null,
    heading: null,
    moving: false,
    updatedAt: Date.now(),
    status: null,
    statusExpiresAt: null,
    statusSetAt: null,
    ...extra,
  };
}

async function renderRow(friends: ReturnType<typeof friend>[], onPick = jest.fn()) {
  const utils = await render(
    <FriendsRow friends={friends as never} bottom={100} left={12} right={72} onPick={onPick} />,
  );
  return { ...utils, onPick };
}

describe('FriendsRow', () => {
  it('draws nothing when no friend is on the map', async () => {
    const { queryByTestId } = await renderRow([]);
    expect(queryByTestId('friends-row')).toBeNull();
  });

  it('shows first names and picks the friend that was tapped', async () => {
    const { getByText, getByLabelText, onPick } = await renderRow([
      friend('a', 'Ella Ek'),
      friend('b', 'Sam Berg'),
    ]);
    expect(getByText('Ella')).toBeTruthy();
    fireEvent.press(getByLabelText('Visa Sam Berg på kartan'));
    expect(onPick).toHaveBeenCalledWith('b');
  });

  it('names a live status in the label and ignores an expired one', async () => {
    const { getByLabelText } = await renderRow([
      friend('a', 'Ella Ek', {
        status: 'Vid macken',
        statusExpiresAt: Date.now() + HOUR,
      }),
      friend('b', 'Sam Berg', { status: 'Gammal', statusExpiresAt: Date.now() - HOUR }),
    ]);
    expect(getByLabelText('Visa Ella Ek på kartan. Status: Vid macken')).toBeTruthy();
    expect(getByLabelText('Visa Sam Berg på kartan')).toBeTruthy();
  });
});

describe('map page FOCUS_FRIEND', () => {
  it('flies to the friend and then reports the same tap a marker sends', () => {
    const html = buildMapHtml('dark');
    expect(html).toContain("msg.type === 'FOCUS_FRIEND'");
    expect(html).toContain("sendToNative({ type: 'FRIEND_TAP', id: msg.id");
  });

  it('lands the friend above the sheet that opens', () => {
    const focus = buildMapHtml('dark').split("msg.type === 'FOCUS_FRIEND'")[1].slice(0, 1600);
    expect(focus).toMatch(
      /offset: \[0, -Math\.round\(map\.getContainer\(\)\.clientHeight \* 0\.26\)\]/,
    );
  });
});
