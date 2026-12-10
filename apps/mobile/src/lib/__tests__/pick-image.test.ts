import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockRequestCamera = jest.fn<() => Promise<unknown>>();
const mockRequestLibrary = jest.fn<() => Promise<unknown>>();
const mockLaunchCamera = jest.fn<() => Promise<unknown>>();
const mockShowToast = jest.fn<(toast: unknown) => void>();
const mockOpenSettings = jest.fn<() => Promise<void>>();

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: () => mockRequestCamera(),
  requestMediaLibraryPermissionsAsync: () => mockRequestLibrary(),
  launchCameraAsync: () => mockLaunchCamera(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('@/store/toast', () => ({ showToast: (toast: unknown) => mockShowToast(toast) }));
jest.mock('react-native', () => ({ Linking: { openSettings: () => mockOpenSettings() } }));

import { pickImage } from '@/lib/pick-image';

type Toast = { message: string; action?: { label: string; onPress: () => void } };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('pickImage', () => {
  it('offers the settings when the camera is denied', async () => {
    mockRequestCamera.mockResolvedValue({ status: 'denied', canAskAgain: false });

    await expect(pickImage({ source: 'camera' })).resolves.toBeNull();

    const toast = mockShowToast.mock.calls[0]?.[0] as Toast;
    expect(mockLaunchCamera).not.toHaveBeenCalled();
    expect(toast.action).toBeDefined();
    toast.action?.onPress();
    expect(mockOpenSettings).toHaveBeenCalled();
  });

  it('opens the camera when it is allowed', async () => {
    mockRequestCamera.mockResolvedValue({ status: 'granted', canAskAgain: true });
    mockLaunchCamera.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://bild.jpg' }] });

    await expect(pickImage({ source: 'camera' })).resolves.toBe('file://bild.jpg');
    expect(mockShowToast).not.toHaveBeenCalled();
  });
});
