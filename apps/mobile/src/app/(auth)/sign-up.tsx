import { useCallback, useRef, useState } from 'react';
import { MINIMUM_AGE } from '@eparadar/legal';
import { Link, router, useFocusEffect } from 'expo-router';
import { BackHandler, Keyboard, Platform, StyleSheet } from 'react-native';

import { t } from '@/i18n';
import { AuthShell } from '@/components/auth-shell';
import { BirthDatePicker, PickedAge, minimumAgeParts } from '@/components/birth-date-picker';
import { Button } from '@/components/button';
import { PasswordField } from '@/components/password-field';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import {
  AgeCheckError,
  checkSignUpAge,
  isSignUpDatabaseError,
  signUpWithProfile,
} from '@/features/auth/api';
import { AuthTopBar } from '@/features/auth/components/auth-top-bar';
import {
  MIN_PASSWORD_LENGTH,
  displayNameError,
  emailError,
  normalizeUsername,
  passwordError,
  usernameError,
} from '@/features/auth/validation';
import { useTheme } from '@/hooks/use-theme';
import { ageOn, birthDateError, toBirthDate, type DateParts } from '@/lib/age';
import { phoneSaysTooYoung } from '@/lib/age-signal';
import { isCaptchaCancelled } from '@/lib/captcha';
import { getErrorMessage } from '@/lib/errors';

const STEPS = ['birthDate', 'name', 'username', 'email', 'password'] as const;
type Step = (typeof STEPS)[number];
type Values = Record<Step, string>;

const VALIDATORS: Record<Step, (value: string) => string | null> = {
  name: displayNameError,
  username: usernameError,
  birthDate: (value) => (value ? birthDateError(value) : t('birthDate.missing')),
  email: emailError,
  password: passwordError,
};

const COPY: Record<Step, { title: string; subtitle: string }> = {
  name: { title: t('signUp.nameTitle'), subtitle: t('signUp.nameSubtitle') },
  username: { title: t('signUp.usernameTitle'), subtitle: t('signUp.usernameSubtitle') },
  birthDate: { title: t('birthDate.title'), subtitle: t('birthDate.why') },
  email: { title: t('signUp.emailTitle'), subtitle: t('signUp.emailSubtitle') },
  password: { title: t('signUp.passwordTitle'), subtitle: t('signUp.passwordSubtitle') },
};

export default function SignUpScreen() {
  const theme = useTheme();
  const [stepIndex, setStepIndex] = useState(0);
  const [values, setValues] = useState<Values>({
    name: '',
    username: '',
    birthDate: '',
    email: '',
    password: '',
  });
  const valuesRef = useRef(values);
  const [errors, setErrors] = useState<Partial<Record<Step, string | null>>>({});
  const [loading, setLoading] = useState(false);
  const [birthParts, setBirthParts] = useState<DateParts>(() => minimumAgeParts());

  const step = STEPS[stepIndex];
  const isLast = stepIndex === STEPS.length - 1;

  const goBack = useCallback(() => {
    if (stepIndex > 0) {
      setStepIndex(stepIndex - 1);
      return true;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/(auth)/start');
    return true;
  }, [stepIndex]);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', goBack);
      return () => subscription.remove();
    }, [goBack]),
  );

  function setValue(value: string) {
    valuesRef.current = { ...valuesRef.current, [step]: value };
    setValues(valuesRef.current);
    if (errors[step]) setErrors((current) => ({ ...current, [step]: VALIDATORS[step](value) }));
  }

  function setBirthDate(parts: DateParts) {
    setBirthParts(parts);
    setValue(toBirthDate(parts));
  }

  function showError(target: Step, message: string) {
    setErrors((current) => ({ ...current, [target]: message }));
    setStepIndex(STEPS.indexOf(target));
  }

  function refuse() {
    router.replace('/age-refused');
  }

  async function next() {
    const entered = valuesRef.current;
    const problem = VALIDATORS[step](entered[step]);
    setErrors((current) => ({ ...current, [step]: problem }));
    if (problem || loading) return;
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
      const result = await signUpWithProfile({
        email,
        password: entered.password,
        username: normalizeUsername(entered.username),
        displayName: entered.name.trim(),
        birthDate: entered.birthDate,
      });
      if (result.needsConfirmation) {
        router.replace({ pathname: '/(auth)/check-email', params: { email } });
      }
    } catch (err) {
      if (isCaptchaCancelled(err)) return;
      const code = (err as { code?: unknown } | null)?.code;
      if (err instanceof AgeCheckError) {
        const target = { invalid_birth_date: 'birthDate', invalid_email: 'email' } as const;
        showError(target[err.reason as keyof typeof target] ?? 'password', err.message);
      } else if (isSignUpDatabaseError(err)) {
        showError('username', t('signUp.usernameTaken'));
      } else if (code === 'user_already_exists' || code === 'email_exists') {
        showError('email', getErrorMessage(err));
      } else if (code === 'email_address_invalid') {
        showError('email', getErrorMessage(err));
      } else {
        showError('password', getErrorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }

  const fieldProps = {
    value: values[step],
    onChangeText: setValue,
    error: errors[step],
    autoFocus: true,
    returnKeyType: isLast ? ('done' as const) : ('next' as const),
    onSubmitEditing: next,
    submitBehavior: 'submit' as const,
  };

  return (
    <AuthShell
      title={COPY[step].title}
      subtitle={COPY[step].subtitle}
      top={<AuthTopBar onBack={goBack} step={stepIndex + 1} total={STEPS.length} />}
      footer={
        <>
          {isLast ? (
            <ThemedText type="caption" themeColor="textSecondary" style={styles.consent}>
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
          ) : null}
          <Button
            label={isLast ? t('auth.signUp') : t('common.next')}
            onPress={next}
            loading={loading}
          />
        </>
      }
    >
      {step === 'name' ? (
        <TextField
          key={step}
          label={t('signUp.displayName')}
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
          maxLength={40}
          {...fieldProps}
        />
      ) : null}
      {step === 'username' ? (
        <TextField
          key={step}
          label={t('signUp.username')}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username-new"
          textContentType="username"
          maxLength={21}
          hint={t('signUp.usernameHint')}
          {...fieldProps}
        />
      ) : null}
      {step === 'birthDate' ? (
        <>
          <BirthDatePicker value={birthParts} onChange={setBirthDate} />
          <PickedAge value={birthParts} picked={!!values.birthDate} />
          {errors.birthDate ? (
            <ThemedText type="error" accessibilityLiveRegion="polite">
              {errors.birthDate}
            </ThemedText>
          ) : null}
        </>
      ) : null}
      {step === 'email' ? (
        <TextField
          key={step}
          label={t('auth.email')}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          {...fieldProps}
        />
      ) : null}
      {step === 'password' ? (
        <PasswordField
          key={step}
          label={t('auth.password')}
          autoComplete="new-password"
          textContentType="newPassword"
          hint={t('auth.passwordHint', { min: MIN_PASSWORD_LENGTH })}
          {...fieldProps}
        />
      ) : null}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  consent: { textAlign: 'center' },
});
