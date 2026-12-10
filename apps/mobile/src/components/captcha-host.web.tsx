import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { SheetBackdrop, SheetPanel } from '@/components/sheet';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  CAPTCHA_SITE_KEY,
  cancelCaptcha,
  failCaptcha,
  showCaptcha,
  solveCaptcha,
  useCaptchaStore,
} from '@/lib/captcha';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let loading: Promise<Turnstile> | null = null;

function loadTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loading) return loading;
  loading = new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error()));
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error());
    };
    document.head.appendChild(script);
  });
  return loading;
}

export function CaptchaHost() {
  const dark = useColorScheme() === 'dark';
  const requestId = useCaptchaStore((state) => state.requestId);
  const interactive = useCaptchaStore((state) => state.interactive);
  const widget = useRef<View>(null);

  useEffect(() => {
    if (requestId === null) return;
    const id = requestId;
    let widgetId: string | null = null;
    let turnstile: Turnstile | null = null;
    let gone = false;
    loadTurnstile().then(
      (api) => {
        const element = widget.current as unknown as HTMLElement | null;
        if (gone || !element) return;
        turnstile = api;
        widgetId = api.render(element, {
          sitekey: CAPTCHA_SITE_KEY,
          theme: dark ? 'dark' : 'light',
          language: 'sv',
          appearance: 'interaction-only',
          callback: (token: string) => solveCaptcha(id, token),
          'error-callback': () => {
            failCaptcha(id);
            return true;
          },
          'timeout-callback': () => failCaptcha(id),
          'before-interactive-callback': () => showCaptcha(id, true),
          'after-interactive-callback': () => showCaptcha(id, false),
        });
      },
      () => failCaptcha(id),
    );
    return () => {
      gone = true;
      if (turnstile && widgetId) turnstile.remove(widgetId);
    };
  }, [requestId, dark]);

  if (requestId === null) return null;

  return (
    <View
      pointerEvents={interactive ? 'auto' : 'none'}
      style={interactive ? styles.layer : styles.hidden}
    >
      <SheetBackdrop onClose={() => cancelCaptcha(requestId)} />
      <SheetPanel modal={interactive} style={styles.card}>
        <ThemedText type="subtitle" accessibilityRole="header" style={styles.center}>
          {t('captcha.heading')}
        </ThemedText>
        <View style={styles.widget}>
          <View ref={widget} style={styles.slot} />
        </View>
        <Button
          label={t('common.cancel')}
          variant="ghost"
          onPress={() => cancelCaptcha(requestId)}
        />
      </SheetPanel>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, zIndex: 1100, justifyContent: 'flex-end' },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden', bottom: 0 },
  card: { paddingHorizontal: Spacing.four, gap: Spacing.three },
  center: { textAlign: 'center' },
  widget: { height: 70, alignItems: 'center' },
  slot: { width: 300, height: 65 },
});
