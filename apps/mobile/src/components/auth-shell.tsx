import { NightColors } from '@eparadar/theme/colors';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { ScreenBackground } from '@/components/screen-background';
import { ThemedText } from '@/components/themed-text';
import { Wordmark } from '@/components/wordmark';
import { Radius, Spacing } from '@/constants/theme';
import { NIGHT_POSTER, NightBackdrop } from '@/features/auth/components/night-backdrop';
import { useWideAuth } from '@/features/auth/use-wide-auth';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';
import { ThemeScheme, useTheme } from '@/hooks/use-theme';
import { PICTURE_RUN } from '@/lib/app-env';

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
  top?: ReactNode;
  plain?: boolean;
};

const BAND_HEIGHT = 220;
const COMPACT_BAND_HEIGHT = 48;
const FADE_HEIGHT = 32;
const POSTER_BLUR = 12;

function PhotoHeader({ top, compact }: { top?: ReactNode; compact: boolean }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      testID="photo-header"
      style={[
        styles.band,
        {
          minHeight: (compact ? COMPACT_BAND_HEIGHT : BAND_HEIGHT) + insets.top,
          paddingTop: insets.top + Spacing.two,
          paddingBottom: compact ? Spacing.two : FADE_HEIGHT,
        },
      ]}
    >
      <Image
        source={NIGHT_POSTER}
        blurRadius={POSTER_BLUR}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: NightColors.veil }]} />
      <LinearGradient colors={[theme.backgroundClear, theme.background]} style={styles.fade} />
      <ThemeScheme value="dark">
        <View style={styles.bandTop}>{top}</View>
        {compact ? null : <Wordmark width={200} decorative />}
      </ThemeScheme>
    </View>
  );
}

function Titles({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.titles}>
      <ThemedText type="title" accessibilityRole="header">
        {title}
      </ThemedText>
      <ThemedText themeColor="textSecondary">{subtitle}</ThemedText>
    </View>
  );
}

function WideShell({ title, subtitle, children, footer, top }: AuthShellProps) {
  return (
    <View style={styles.wide}>
      <NightBackdrop style={styles.panel} />
      <ScrollView
        style={styles.side}
        contentContainerStyle={styles.sideContent}
        keyboardShouldPersistTaps="handled"
      >
        {top}
        <Titles title={title} subtitle={subtitle} />
        <View style={styles.fields}>{children}</View>
        <View style={styles.wideFooter}>{footer}</View>
      </ScrollView>
    </View>
  );
}

function PlainHeader({ top }: { top?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View testID="plain-header" style={[styles.plain, { paddingTop: insets.top }]}>
      {top}
    </View>
  );
}

export function AuthShell(props: AuthShellProps) {
  return useWideAuth() ? <WideShell {...props} /> : <PhoneShell {...props} />;
}

function PhoneShell({ title, subtitle, children, footer, top, plain }: AuthShellProps) {
  const theme = useTheme();
  const keyboardOpen = useKeyboardOpen();
  const compact = plain || keyboardOpen;
  const [offset, setOffset] = useState(0);
  const [viewHeight, setViewHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const pastBand = !compact && offset > BAND_HEIGHT;
  const moreBelow = contentHeight - offset - viewHeight > 1;
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    setOffset(event.nativeEvent.contentOffset.y);
  const header = plain ? <PlainHeader top={top} /> : <PhotoHeader top={top} compact={compact} />;
  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.container}>
        <KeyboardAvoider style={styles.container}>
          <StatusBar style={plain || pastBand ? 'auto' : 'light'} />
          {compact ? header : null}
          <ScrollView
            testID="auth-scroll"
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={!PICTURE_RUN}
            onScroll={onScroll}
            onLayout={(event) => setViewHeight(event.nativeEvent.layout.height)}
            onContentSizeChange={(_, height) => setContentHeight(height)}
            scrollEventThrottle={16}
          >
            {compact ? null : header}
            <View style={styles.body}>
              <Titles title={title} subtitle={subtitle} />
              <View style={styles.fields}>{children}</View>
            </View>
          </ScrollView>
          <View
            testID="auth-footer"
            style={[
              styles.footer,
              { borderTopColor: moreBelow ? theme.separator : theme.backgroundClear },
            ]}
          >
            {footer}
          </View>
        </KeyboardAvoider>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1 },
  band: {
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    overflow: 'hidden',
  },
  bandTop: { minHeight: 56, marginHorizontal: -Spacing.four },
  plain: { minHeight: 56 },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: FADE_HEIGHT },
  body: {
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
  },
  titles: { gap: Spacing.one },
  fields: { gap: Spacing.three },
  footer: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  wide: { flex: 1, flexDirection: 'row', gap: Spacing.five, padding: Spacing.four },
  panel: { flex: 1, borderRadius: Radius.lg },
  side: { width: 420, flexGrow: 0 },
  sideContent: { flexGrow: 1, justifyContent: 'center', gap: Spacing.four },
  wideFooter: { gap: Spacing.two },
});
