import { useCallback, useEffect, useRef, useState } from 'react';
import { MINIMUM_AGE } from '@eparadar/legal';
import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { BackHandler, Keyboard, type TextInputInstance } from 'react-native';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { BirthDatePicker, PickedAge, todayParts } from '@/components/birth-date-picker';
import { Button } from '@/components/button';
import { PasswordField } from '@/components/password-field';
import { Tappable } from '@/components/tappable';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { AgeCheckError, checkSignUpAge, signUpWithBirthDate } from '@/features/auth/api';
import { suggestEmail } from '@/features/auth/email-typo';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import { signUpProgress } from '@/features/auth/sign-up-steps';
import { MIN_PASSWORD_LENGTH, emailError, passwordError } from '@/features/auth/validation';
import { useTheme } from '@/hooks/use-theme';
import { ageOn, birthDateError, toBirthDate, type DateParts } from '@/lib/age';
import { markAgeRefused, wasAgeRefused } from '@/lib/age-refusal';
import { phoneSaysTooYoung } from '@/lib/age-signal';
import { getErrorMessage } from '@/lib/errors';
import { ON_WEB } from '@/lib/platform';
import { goBackOr } from '@/lib/navigation';

const STEPS = ['birthDate', 'account'] as const;
type Field = 'birthDate' | 'email' | 'password';
type Values = Record<Field, string>;

const VALIDATORS: Record<Field, (value: string) => string | null> = {
  birthDate: (value) => (value ? birthDateError(value) : t('birthDate.missing')),
  email: emailError,
  password: passwordError,
};

const STEP_FIELDS: Record<(typeof STEPS)[number], Field[]> = {
  birthDate: ['birthDate'],
  account: ['email', 'password'],
};

const COPY = {
  birthDate: { title: t('birthDate.title'), subtitle: t('birthDate.why') },
  account: { title: t('signUp.accountTitle'), subtitle: t('signUp.accountSubtitle') },
};

export default function SignUpScreen() {
  const theme = useTheme();
  const [stepIndex, setStepIndex] = useState(0);
  const { email: typedEmail = '' } = useLocalSearchParams<{ email?: string }>();
  const [values, setValues] = useState<Values>({ birthDate: '', email: typedEmail, password: '' });
  const valuesRef = useRef(values);
  const passwordRef = useRef<TextInputInstance>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string | null>>>({});
  const [loading, setLoading] = useState(false);
  const [birthParts, setBirthParts] = useState<DateParts>(() => todayParts());
  const [refusedBefore, setRefusedBefore] = useState(false);
  const [existingEmail, setExistingEmail] = useState<string | null>(null);
  const emailSuggestion = suggestEmail(values.email);

  useEffect(() => {
    let active = true;
    wasAgeRefused().then((refused) => {
      if (!active || !refused) return;
      setRefusedBefore(true);
      router.replace('/age-refused');
    });
    return () => {
      active = false;
    };
  }, []);

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  const goBack = useCallback(() => {
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
      return true;
    }
    goBackOr('/(auth)/start');
    return true;
  }, [stepIndex]);

  useFocusEffect(
    useCallback(() => {
      if (ON_WEB) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', goBack);
      return () => subscription.remove();
    }, [goBack]),
  );

  function setValue(field: Field, value: string) {
    if (field === 'email') setExistingEmail(null);
    valuesRef.current = { ...valuesRef.current, [field]: value };
    setValues(valuesRef.current);
    if (errors[field]) setErrors((current) => ({ ...current, [field]: VALIDATORS[field](value) }));
  }

  function setBirthDate(parts: DateParts) {
    setBirthParts(parts);
    setValue('birthDate', toBirthDate(parts));
  }

  function showError(field: Field, message: string) {
    setErrors((current) => ({ ...current, [field]: message }));
    setStepIndex(field === 'birthDate' ? 0 : 1);
  }

  function refuse() {
    void markAgeRefused();
    router.replace('/age-refused');
  }

  async function next() {
    const entered = valuesRef.current;
    const problems = Object.fromEntries(
      STEP_FIELDS[step].map((field) => [field, VALIDATORS[field](entered[field])]),
    );
    setErrors((current) => ({ ...current, ...problems }));
    if (Object.values(problems).some(Boolean) || loading) return;
    if (step === 'birthDate') {
      if (ageOn(entered.birthDate) < MINIMUM_AGE || (await phoneSaysTooYoung())) {
        refuse();
        return;
      }
    }
    if (!isLast) {
      setStepIndex(stepIndex + 1);
      return;
    }
    Keyboard.dismiss();
    setLoading(true);
    try {
      const email = entered.email.trim();
      const allowed = await checkSignUpAge(email, entered.birthDate);
      if (!allowed) {
        refuse();
        return;
      }
      const result = await signUpWithBirthDate({
        email,
        password: entered.password,
        birthDate: entered.birthDate,
      });
      if (result.existingAccount) {
        setExistingEmail(email);
        return;
      }
      if (result.needsConfirmation) {
        router.replace({ pathname: '/(auth)/check-email', params: { email, signUp: '1' } });
      }
    } catch (err) {
      const code = (err as { code?: unknown } | null)?.code;
      if (err instanceof AgeCheckError) {
        const target = { invalid_birth_date: 'birthDate', invalid_email: 'email' } as const;
        showError(target[err.reason as keyof typeof target] ?? 'password', err.message);
      } else if (
        code === 'user_already_exists' ||
        code === 'email_exists' ||
        code === 'email_address_invalid'
      ) {
        showError('email', getErrorMessage(err));
      } else {
        showError('password', getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      plain
      title={COPY[step].title}
      subtitle={COPY[step].subtitle}
      top={<AuthTopBar onBack={goBack} {...signUpProgress(step)} />}
      footer={
        <Button
          label={isLast ? t('auth.signUp') : t('common.next')}
          onPress={next}
          loading={loading}
        />
      }
    >
      {refusedBefore ? null : step === 'birthDate' ? (
        <>
          <BirthDatePicker value={birthParts} onChange={setBirthDate} />
          <PickedAge value={birthParts} picked={!!values.birthDate} />
          {errors.birthDate ? (
            <ThemedText type="error" accessibilityLiveRegion="polite">
              {errors.birthDate}
            </ThemedText>
          ) : null}
        </>
      ) : (
        <>
          <TextField
            label={t('auth.email')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            autoFocus
            nextField={passwordRef}
            value={values.email}
            onChangeText={(value) => setValue('email', value)}
            error={errors.email}
          />
          {emailSuggestion && !existingEmail ? (
            <Tappable
              accessibilityLabel={t('signUp.emailTypo', { email: emailSuggestion })}
              onPress={() => setValue('email', emailSuggestion)}
            >
              <ThemedText type="small" themeColor="brandOnSurface">
                {t('signUp.emailTypo', { email: emailSuggestion })}
              </ThemedText>
            </Tappable>
          ) : null}
          {existingEmail ? (
            <>
              <ThemedText accessibilityLiveRegion="polite">
                {t('signUp.existingAccount')}
              </ThemedText>
              <Button
                label={t('auth.logIn')}
                variant="secondary"
                onPress={() =>
                  router.replace({ pathname: '/(auth)/login', params: { email: existingEmail } })
                }
              />
            </>
          ) : null}
          <PasswordField
            ref={passwordRef}
            label={t('auth.password')}
            autoComplete="new-password"
            textContentType="newPassword"
            hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })}
            value={values.password}
            onChangeText={(value) => setValue('password', value)}
            onSubmitEditing={next}
            error={errors.password}
          />
          <ThemedText type="caption" themeColor="textSecondary">
            {t('signUp.consentStart')}{' '}
            <Link href="/terms" style={{ color: theme.brandOnSurface }}>
              {t('signUp.terms')}
            </Link>{' '}
            {t('signUp.and')}{' '}
            <Link href="/community" style={{ color: theme.brandOnSurface }}>
              {t('signUp.community')}
            </Link>
            {t('signUp.privacyIntro')}{' '}
            <Link href="/privacy" style={{ color: theme.brandOnSurface }}>
              {t('signUp.privacy')}
            </Link>
            .
          </ThemedText>
        </>
      )}
    </AuthShell>
  );
}
