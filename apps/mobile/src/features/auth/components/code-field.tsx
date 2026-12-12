import { t } from '@/i18n';
import { TextField } from '@/components/text-field';
import { CODE_LENGTH } from '@/features/auth/api';

type CodeFieldProps = {
  value: string;
  onChange: (code: string) => void;
  onSubmit: () => void;
  error: string | null;
  testID: string;
};

export function CodeField({ value, onChange, onSubmit, error, testID }: CodeFieldProps) {
  return (
    <TextField
      label={t('checkEmail.code')}
      value={value}
      onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, CODE_LENGTH))}
      error={error}
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={CODE_LENGTH}
      counter={false}
      returnKeyType="done"
      onSubmitEditing={onSubmit}
      testID={testID}
    />
  );
}
