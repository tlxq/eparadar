import { useQuery } from '@tanstack/react-query';

import { useUserId } from '@/hooks/use-user-id';
import { queryKeys } from '@/lib/query-keys';
import { supabase } from '@/lib/supabase';

async function fetchMyBirthYear(userId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('user_ages')
    .select('birth_year')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.birth_year ?? null;
}

export async function saveBirthDate(birthDate: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('set_my_birth_date', { p_birth_date: birthDate });
  if (error) throw error;
  return data === true;
}

export function useMyBirthYear() {
  const userId = useUserId();
  return useQuery({
    queryKey: queryKeys.birthYear(userId),
    queryFn: () => fetchMyBirthYear(userId!),
    enabled: !!userId,
  });
}
