import { t } from '@/i18n';
import { supabase } from '@/lib/supabase';

export async function deleteOwnRow(table: 'posts' | 'cars', id: string) {
  const { data, error } = await supabase.from(table).delete().eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error(t('errors.deleteOwn'));
}
