import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable as mockPressable, Text as mockText, TextInput } from 'react-native';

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
jest.mock('@/components/action-sheet', () => ({
  ActionSheet: ({ actions }: { actions: { label: string; onPress: () => void }[] }) => {
    const Pressable = mockPressable;
    const Text = mockText;
    return actions.map((action) => (
      <Pressable key={action.label} onPress={action.onPress}>
        <Text>{action.label}</Text>
      </Pressable>
    ));
  },
}));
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

import { createCar } from '@/features/cars/api';
import { uploadCarPhoto } from '@/lib/image-upload';
import { pickImage } from '@/lib/pick-image';
import { CarForm } from '@/features/profile/components/car-form';

describe('CarForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('Enter moves Märke, Modell, Smeknamn in order', async () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus').mockImplementation(() => {});
    const screen = await render(
      <QueryWrapper>
        <CarForm />
      </QueryWrapper>,
    );
    const order = ['Märke (valfritt)', 'Modell (valfritt)'];
    for (const label of order) {
      await fireEvent(screen.getByLabelText(label), 'submitEditing', { nativeEvent: { text: '' } });
    }
    const focused = focus.mock.contexts.map(
      (node) => (node as { props: { accessibilityLabel?: string } }).props.accessibilityLabel,
    );
    expect(focused).toEqual(['Modell (valfritt)', 'Smeknamn (valfritt)']);
    focus.mockRestore();
  });

  it('offers matching makes and fills the field from a tap', async () => {
    const screen = await render(
      <QueryWrapper>
        <CarForm />
      </QueryWrapper>,
    );
    await fireEvent.changeText(screen.getByLabelText('Märke (valfritt)'), 'vol');
    expect(screen.getByText('Volkswagen')).toBeTruthy();
    await fireEvent.press(screen.getByText('Volvo'));
    expect(screen.getByLabelText('Märke (valfritt)').props.value).toBe('Volvo');
    expect(screen.queryByText('Volvo')).toBeNull();
  });

  it('shows the year as a row that opens a picker, not a text field', async () => {
    const screen = await render(
      <QueryWrapper>
        <CarForm />
      </QueryWrapper>,
    );
    expect(screen.getByText('Välj årsmodell')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Årsmodell, Välj årsmodell'));
    await fireEvent.press(screen.getByText('Klar'));
    expect(screen.getByText('1990')).toBeTruthy();
  });

  it('asks for a photo and nothing else before saving a new car', async () => {
    const screen = await render(
      <QueryWrapper>
        <CarForm />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByText('Spara bil'));
    expect(screen.getByText('Välj en bild på bilen.')).toBeTruthy();
    expect(createCar).not.toHaveBeenCalled();
  });

  it('saves a car with only a photo', async () => {
    jest.mocked(pickImage).mockResolvedValue('file:///car.jpg');
    jest.mocked(uploadCarPhoto).mockResolvedValue('user-1/car.jpg');
    const screen = await render(
      <QueryWrapper>
        <CarForm />
      </QueryWrapper>,
    );
    await fireEvent.press(screen.getByLabelText('Lägg till bild'));
    await fireEvent.press(screen.getByText('Välj bild'));
    await fireEvent.press(screen.getByText('Spara bil'));
    await waitFor(() =>
      expect(createCar).toHaveBeenCalledWith({
        ownerId: 'user-1',
        make: null,
        model: null,
        year: null,
        nickname: null,
        color: null,
        photoUrl: 'user-1/car.jpg',
      }),
    );
  });
});
