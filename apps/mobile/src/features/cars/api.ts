import { t } from '@/i18n';
import type { DbRow } from '@/lib/db-types';
import { deleteOwnRow } from '@/lib/delete-own';
import { removeStoredFile } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

export type Car = DbRow<'cars'>;

export async function fetchMyCars(userId: string): Promise<Car[]> {
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createCar(input: {
  ownerId: string;
  make: string;
  model: string;
  year: number | null;
  nickname: string | null;
  photoUrl?: string | null;
  color?: string | null;
}) {
  const { error } = await supabase.from('cars').insert({
    owner_id: input.ownerId,
    make: input.make,
    model: input.model,
    year: input.year,
    nickname: input.nickname,
    photo_url: input.photoUrl ?? null,
    color: input.color ?? null,
  });
  if (error) throw error;
}

export async function fetchCar(carId: string): Promise<Car | null> {
  const { data, error } = await supabase.from('cars').select('*').eq('id', carId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateCar(
  carId: string,
  input: {
    make: string;
    model: string;
    year: number | null;
    nickname: string | null;
    photoUrl: string | null;
    color: string | null;
  },
): Promise<void> {
  const { data, error } = await supabase
    .from('cars')
    .update({
      make: input.make,
      model: input.model,
      year: input.year,
      nickname: input.nickname,
      photo_url: input.photoUrl,
      color: input.color,
    })
    .eq('id', carId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error(t('car.saveNotOwn'));
}

export async function removeCarPhoto(url: string | null): Promise<void> {
  await removeStoredFile('car-photos', url);
}

export async function setCarColor(carId: string, color: string | null): Promise<void> {
  const { error } = await supabase.from('cars').update({ color }).eq('id', carId);
  if (error) throw error;
}

export async function deleteCar(car: Pick<Car, 'id' | 'photo_url'>): Promise<void> {
  await deleteOwnRow('cars', car.id);
  await removeStoredFile('car-photos', car.photo_url);
}
