import { t } from '@/i18n';

export function carName(car: {
  nickname: string | null;
  make: string | null;
  model: string | null;
}) {
  return car.nickname || [car.make, car.model].filter(Boolean).join(' ') || t('car.unnamed');
}
