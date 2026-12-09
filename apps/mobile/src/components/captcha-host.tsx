import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { Captcha, Common } from '@/constants/strings';
import { Overlay, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import {
  CAPTCHA_SITE_KEY,
  cancelCaptcha,
  failCaptcha,
  showCaptcha,
  solveCaptcha,
  useCaptchaStore,
} from '@/lib/captcha';

const ORIGIN = 'https://eparadar.se';

function captchaPage(siteKey: string, dark: boolean) {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;background:transparent;display:flex;justify-content:center}</style>
<script>
function send(type, token) { window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, token: token })); }
function ready() {
  turnstile.render('#widget', {
    sitekey: ${JSON.stringify(siteKey)},
    theme: ${JSON.stringify(dark ? 'dark' : 'light')},
    language: 'sv',
    appearance: 'interaction-only',
    callback: function (token) { send('token', token); },
    'error-callback': function () { send('error'); return true; },
    'timeout-callback': function () { send('error'); },
    'before-interactive-callback': function () { send('interactive'); },
    'after-interactive-callback': function () { send('done'); }
  });
}
</script>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=ready" async defer></script>
</head><body><div id="widget"></div></body></html>`;
}

export function CaptchaHost() {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const requestId = useCaptchaStore((state) => state.requestId);
  const interactive = useCaptchaStore((state) => state.interactive);
  const html = useMemo(() => captchaPage(CAPTCHA_SITE_KEY, dark), [dark]);

  if (requestId === null) return null;

  function onMessage(event: WebViewMessageEvent) {
    if (requestId === null) return;
    let message: { type?: string; token?: string };
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (message.type === 'token' && message.token) solveCaptcha(requestId, message.token);
    else if (message.type === 'error') failCaptcha(requestId);
    else if (message.type === 'interactive') showCaptcha(requestId, true);
    else if (message.type === 'done') showCaptcha(requestId, false);
  }

  return (
    <View
      pointerEvents={interactive ? 'auto' : 'none'}
      style={interactive ? styles.layer : styles.hidden}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={Common.cancel}
        style={styles.backdrop}
        onPress={() => cancelCaptcha(requestId)}
      />
      <View
        accessibilityViewIsModal={interactive}
        style={[styles.card, { backgroundColor: theme.backgroundElement }]}
      >
        <ThemedText type="subtitle" accessibilityRole="header" style={styles.center}>
          {Captcha.heading}
        </ThemedText>
        <View style={styles.widget}>
          <WebView
            key={requestId}
            originWhitelist={['*']}
            source={{ html, baseUrl: ORIGIN }}
            onMessage={onMessage}
            onError={() => failCaptcha(requestId)}
            javaScriptEnabled
            style={styles.webview}
          />
        </View>
        <Button label={Common.cancel} variant="ghost" onPress={() => cancelCaptcha(requestId)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, zIndex: 1100, justifyContent: 'flex-end' },
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden', bottom: 0 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: Overlay.scrim },
  card: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.four,
    gap: Spacing.three,
    alignItems: 'stretch',
  },
  center: { textAlign: 'center' },
  widget: { height: 70, alignItems: 'center' },
  webview: { width: 300, height: 70, backgroundColor: 'transparent' },
});
