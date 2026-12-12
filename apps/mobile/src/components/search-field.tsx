import type { ComponentProps } from 'react';

import { t } from '@/i18n';
import { IconButton } from '@/components/icon-button';
import { TextField } from '@/components/text-field';

type SearchFieldProps = Omit<
  ComponentProps<typeof TextField>,
  'trailing' | 'value' | 'onChangeText'
> & {
  value: string;
  onChangeText: (text: string) => void;
};

export function SearchField(props: SearchFieldProps) {
  return (
    <TextField
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="search"
      {...props}
      trailing={
        props.value ? (
          <IconButton
            icon="close-circle"
            variant="plain"
            accessibilityLabel={t('common.clearSearch')}
            onPress={() => props.onChangeText('')}
          />
        ) : undefined
      }
    />
  );
}
