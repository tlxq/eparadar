import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));

import NotFoundScreen from '@/app/+not-found';

describe('not found screen', () => {
  it('says the page is missing in Swedish and leads back to the start', async () => {
    const screen = await render(<NotFoundScreen />);
    expect(screen.getByText('Sidan finns inte')).toBeTruthy();
    fireEvent.press(screen.getByText('Till start'));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
