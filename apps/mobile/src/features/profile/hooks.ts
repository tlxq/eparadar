import { useQuery } from '@tanstack/react-query';

import { useFriends } from '@/features/friends/hooks';
import { usePostPages } from '@/hooks/use-post-pages';
import { useUserId } from '@/hooks/use-user-id';
import { countMyPosts, fetchPosts } from '@/features/feed/api';
import { fetchCar, fetchMyCars } from '@/features/cars/api';
import { fetchMutualFriends, friendProfile } from '@/features/friends/api';
import { fetchProfile } from '@/features/profile/api';
import { queryKeys } from '@/lib/query-keys';

export function useProfile() {
  return usePersonProfile(useUserId());
}

export function useMyCars() {
  return usePersonCars(useUserId());
}

export function useMyPostCount() {
  return usePersonPostCount(useUserId());
}

export function usePersonProfile(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.profile(userId),
    queryFn: () => fetchProfile(userId!),
    enabled: !!userId,
  });
}

export function usePersonCars(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.cars(userId),
    queryFn: () => fetchMyCars(userId!),
    enabled: !!userId && enabled,
  });
}

export function usePersonPostCount(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.myPostCount(userId),
    queryFn: () => countMyPosts(userId!),
    enabled: !!userId && enabled,
  });
}

export function usePersonPosts(userId: string | undefined, enabled = true) {
  return usePostPages(
    queryKeys.authorPosts(userId),
    (page) => fetchPosts(page, userId),
    !!userId && enabled,
  );
}

export function useMutualFriends(userId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.mutualFriends(userId),
    queryFn: () => fetchMutualFriends(userId!),
    enabled: !!userId && enabled,
  });
}

export function useCar(carId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.car(carId),
    queryFn: () => fetchCar(carId!),
    enabled: !!carId,
  });
}

export function useCarPosts(carId: string | undefined, enabled = true) {
  return usePostPages(
    queryKeys.carPosts(carId),
    (page) => fetchPosts(page, undefined, carId),
    !!carId && enabled,
  );
}

export function useIsFriend(personId: string | undefined) {
  const myUserId = useUserId();
  const friends = useFriends();
  const isFriend =
    !!myUserId && !!friends.data?.some((f) => friendProfile(f, myUserId).id === personId);
  return { isFriend, isLoading: friends.isLoading };
}
