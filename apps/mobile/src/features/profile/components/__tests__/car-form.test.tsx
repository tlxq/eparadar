import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';
import { TextInput } from 'react-native';

import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('@/components/form-screen', () => ({
  FormScreen: ({ children, footer }: { children: unknown; footer: unknown }) => (
    <>
      {children}
      {footer}
    </>
  ),
}));
jest.mock('@/features/map/car-color-picker', () => ({ CarColorPicker: () => null }));
jest.mock('@/components/photo-source-sheet', () => ({ PhotoSourceSheet: () => null }));
jest.mock('@/hooks/use-car-photo-url', () => ({ useCarPhotoUrl: () => null }));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));
jest.mock('@/features/cars/api', () => ({
  createCar: jest.fn(),
  updateCar: jest.fn(),
  removeCarPhoto: jest.fn(),
}));
jest.mock('@/lib/image-upload', () => ({ uploadCarPhoto: jest.fn() }));
jest.mock('@/lib/pick-image', () => ({ pickImage: jest.fn() }));
jest.mock('@/store/toast', () => ({ showToast: jest.fn() }));

import { CarForm } from '@/features/profile/components/car-form';

describe('CarForm', () => {
  it('Enter moves Märke, Modell, Årsmodell, Smeknamn in order', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockImplementation(() => {});
    const screen = await render(
      <QueryWrapper>
        <CarForm />
      </QueryWrapper>,
    );
    const order = ['Märke', 'Modell', 'Årsmodell'];
    for (const label of order) {
      await fireEvent(screen.getByLabelText(label), 'submitEditing', { nativeEvent: { text: '' } });
    }
    const focused = focus.mock.contexts.map(
      (node) => (node as { props: { accessibilityLabel?: string } }).props.accessibilityLabel,
    );
    expect(focused).toEqual(['Modell', 'Årsmodell', 'Smeknamn (valfritt)']);
    focus.mockRestore();
  });
});
