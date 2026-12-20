import { t } from '@/i18n';
import { TextField } from '@/components/text-field';
import { CODE_LENGTH } from '@/features/auth/api';

type CodeFieldProps = {
  value: string;
  onChange: (code: string) => void;
  onSubmit: () => void;
  onComplete?: (code: string) => void;
  error: string | null;
  testID: string;
};

export function CodeField({
  value,
  onChange,
  onSubmit,
  onComplete,
  error,
  testID,
}: CodeFieldProps) {
  function change(text: string) {
    const code = text.replace(/\D/g, '').slice(0, CODE_LENGTH);
    onChange(code);
    if (code.length === CODE_LENGTH && value.length < CODE_LENGTH) onComplete?.(code);
  }

  return (
    <TextField
      label={t('checkEmail.code')}
      value={value}
      onChangeText={change}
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
