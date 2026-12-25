import { describe, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';

const mockRedirect = jest.fn();
jest.mock('@/lib/platform', () => ({ ON_WEB: true }));
jest.mock('expo-router', () => ({
  Redirect: (props: { href: string }) => {
    mockRedirect(props.href);
    return null;
  },
  router: { replace: jest.fn() },
}));
jest.mock('expo-camera', () => ({
  CameraView: () => {
    throw new Error('the camera must not open on the web');
  },
  useCameraPermissions: () => {
    throw new Error('the camera permission must not be asked on the web');
  },
}));

import ScanPolareLinkRoute from '@/app/friends/scan';

describe('Skanna kod on the web', () => {
  it('sends you to adding a polare by name, without touching the camera', async () => {
    await render(<ScanPolareLinkRoute />);
    expect(mockRedirect).toHaveBeenCalledWith('/friends/add');
  });
});
