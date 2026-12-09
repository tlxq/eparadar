import { afterEach, describe, expect, it } from '@jest/globals';
import { onlineManager } from '@tanstack/react-query';
import { act, render } from '@testing-library/react-native';

import { OfflineBar } from '@/components/offline-bar';
import { t } from '@/i18n';

describe('OfflineBar', () => {
  afterEach(() => onlineManager.setOnline(true));

  it('shows while offline and goes away when the net is back', async () => {
    const view = await render(<OfflineBar />);
    expect(view.queryByText(t('offline.bar'))).toBeNull();

    await act(async () => onlineManager.setOnline(false));
    expect(view.getByText(t('offline.bar'))).toBeTruthy();

    await act(async () => onlineManager.setOnline(true));
    expect(view.queryByText(t('offline.bar'))).toBeNull();
  });
});
