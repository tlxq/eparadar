import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render } from '@testing-library/react-native';

import NewPostScreen from '@/app/post/new';
import { QueryWrapper } from '@/test-utils/query-client';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: () => 'light' }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: unknown }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: jest.fn(),
  HeaderHeightContext: require('react').createContext(undefined),
}));
jest.mock('expo-location', () => ({}));
jest.mock('@/hooks/use-user-id', () => ({ useUserId: () => 'user-1' }));

const mockCreatePost = jest.fn<(input: unknown) => Promise<string>>();
const mockUpdatePostBody = jest.fn<(id: string, body: string | null) => Promise<void>>();
jest.mock('@/features/feed/api', () => ({
  createPost: (input: unknown) => mockCreatePost(input),
  updatePostBody: (id: string, body: string | null) => mockUpdatePostBody(id, body),
  dropPostOnMap: jest.fn(),
}));

let mockEditing: { body: string | null; image_url: string | null } | undefined;
jest.mock('@/features/feed/hooks', () => ({ usePost: () => ({ data: mockEditing }) }));

let mockCars: { id: string; nickname: string | null; make: string; model: string }[] = [];
jest.mock('@/features/profile/hooks', () => ({
  useMyCars: () => ({ data: mockCars }),
}));
jest.mock('@/hooks/use-profile', () => ({
  useProfile: () => ({ data: { display_name: 'Test' } }),
}));

let mockParams: Record<string, string> = {};

describe('NewPostScreen car picker', () => {
  beforeEach(() => {
    mockParams = {};
    mockCreatePost.mockReset();
    mockCreatePost.mockResolvedValue('post-1');
  });

  async function publish(carName: string | null) {
    const screen = await render(
      <QueryWrapper>
        <NewPostScreen />
      </QueryWrapper>,
    );
    if (carName) await fireEvent.press(screen.getByText(carName));
    await fireEvent.changeText(screen.getByPlaceholderText('Vad händer med bilen?'), 'Hej');
    await fireEvent.press(screen.getByText('Dela'));
    return screen;
  }

  it('says that only friends see the post', async () => {
    const screen = await render(
      <QueryWrapper>
        <NewPostScreen />
      </QueryWrapper>,
    );
    expect(screen.getByText('Bara dina polare ser det')).toBeTruthy();
  });

  it('tags the only car without a tap', async () => {
    mockCars = [{ id: 'car-1', nickname: 'Volvon', make: 'Volvo', model: '240' }];
    await publish(null);
    expect(mockCreatePost).toHaveBeenCalledWith(expect.objectContaining({ carId: 'car-1' }));
  });

  it('starts on the first car when there are several', async () => {
    mockCars = [
      { id: 'car-1', nickname: 'Volvon', make: 'Volvo', model: '240' },
      { id: 'car-2', nickname: 'Saaben', make: 'Saab', model: '900' },
    ];
    await publish(null);
    expect(mockCreatePost).toHaveBeenCalledWith(expect.objectContaining({ carId: 'car-1' }));
  });

  it('lets the user untag the preselected car', async () => {
    mockCars = [{ id: 'car-1', nickname: 'Volvon', make: 'Volvo', model: '240' }];
    await publish('Volvon');
    expect(mockCreatePost).toHaveBeenCalledWith(expect.objectContaining({ carId: null }));
  });
});

describe('NewPostScreen editing', () => {
  beforeEach(() => {
    mockParams = { edit: 'post-9' };
    mockCars = [{ id: 'car-1', nickname: 'Volvon', make: 'Volvo', model: '240' }];
    mockEditing = { body: 'Gammal text', image_url: null };
    mockUpdatePostBody.mockReset();
    mockUpdatePostBody.mockResolvedValue(undefined);
    mockCreatePost.mockReset();
  });

  it('fills in the text and saves it on the same post', async () => {
    const screen = await render(
      <QueryWrapper>
        <NewPostScreen />
      </QueryWrapper>,
    );
    const input = screen.getByPlaceholderText('Vad händer med bilen?');
    expect(input.props.value).toBe('Gammal text');
    expect(screen.queryByText('Volvon')).toBeNull();
    await fireEvent.changeText(input, 'Ny text');
    await fireEvent.press(screen.getByText('Spara'));
    expect(mockUpdatePostBody).toHaveBeenCalledWith('post-9', 'Ny text');
    expect(mockCreatePost).not.toHaveBeenCalled();
  });

  it('puts the caret after the text, so typing adds to the end', async () => {
    const screen = await render(
      <QueryWrapper>
        <NewPostScreen />
      </QueryWrapper>,
    );
    const input = screen.getByPlaceholderText('Vad händer med bilen?');
    expect(input.props.selection).toEqual({ start: 11, end: 11 });
  });
});
