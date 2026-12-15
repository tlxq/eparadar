import { NightColors } from '@eparadar/theme/colors';
import { LinearGradient } from 'expo-linear-gradient';
import { type Href, router, useFocusEffect, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { type RefObject, useCallback, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Wordmark } from '@/components/wordmark';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { NightBackdrop, type NightBackdropHandle } from '@/features/auth/components/night-backdrop';
import { DEMO_CODE } from '@/features/auth/demo-code';
import { useWideAuth } from '@/features/auth/use-wide-auth';
import { ThemeScheme, useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

const SHADE = [
  NightColors.shadeTop,
  NightColors.shadeHigh,
  NightColors.shadeMid,
  NightColors.shadeBottom,
] as const;
const SHADE_STOPS = [0, 0.3, 0.55, 0.82] as const;

function StartContent({ onGo }: { onGo: (href: Href) => void }) {
  return (
    <View style={styles.content}>
      <View style={styles.hero}>
        <Wordmark width={300} style={styles.wordmark} />
        <ThemedText style={Typography.lead}>{t('start.tagline')}</ThemedText>
      </View>
      <View style={styles.buttons}>
        {DEMO_CODE ? <Button label={t('start.demo')} onPress={() => onGo('/(auth)/demo')} /> : null}
        <Button
          label={t('auth.signUp')}
          variant={DEMO_CODE ? 'secondary' : 'primary'}
          onPress={() => onGo('/(auth)/sign-up')}
        />
        <Button label={t('auth.logIn')} variant="secondary" onPress={() => onGo('/(auth)/login')} />
      </View>
    </View>
  );
}

function FullScreen({ onGo, backdrop }: ScreenProps) {
  const theme = useTheme();
  const focused = useIsFocused();
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {focused ? <StatusBar style="light" /> : null}
      <NightBackdrop ref={backdrop} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={SHADE} locations={SHADE_STOPS} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.container}>
        <StartContent onGo={onGo} />
      </SafeAreaView>
    </View>
  );
}

type ScreenProps = { onGo: (href: Href) => void; backdrop: RefObject<NightBackdropHandle | null> };

export default function StartScreen() {
  const wide = useWideAuth();
  const backdrop = useRef<NightBackdropHandle>(null);
  const leaving = useRef(false);

  useFocusEffect(
    useCallback(() => {
      leaving.current = false;
    }, []),
  );

  const go = (href: Href) => {
    if (leaving.current) return;
    leaving.current = true;
    backdrop.current?.flash();
    router.push(href);
  };

  if (wide) {
    return (
      <View style={styles.wide}>
        <NightBackdrop ref={backdrop} style={styles.panel} />
        <View style={styles.side}>
          <StartContent onGo={go} />
        </View>
      </View>
    );
  }

  return (
    <ThemeScheme value="dark">
      <FullScreen onGo={go} backdrop={backdrop} />
    </ThemeScheme>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: Spacing.five,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.three,
  },
  hero: { gap: Spacing.three },
  wordmark: { maxWidth: '100%' },
  buttons: { gap: Spacing.two },
  wide: {
    flex: 1,
    flexDirection: 'row',
    gap: Spacing.five,
    padding: Spacing.four,
  },
  panel: { flex: 1, borderRadius: Radius.lg },
  side: { width: 420, justifyContent: 'center' },
});
