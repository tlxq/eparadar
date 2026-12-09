import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OfflineBar } from '@/components/offline-bar';
import { ThemedText } from '@/components/themed-text';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useToastStore } from '@/store/toast';

const DURATION_MS = 4000;

export function ToastHost() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToastStore((state) => state.toast);
  const dismiss = useToastStore((state) => state.dismiss);
  const pressAction = useToastStore((state) => state.pressAction);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!toast) return;
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(toast.message);
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    const timer = setTimeout(dismiss, toast.action ? DURATION_MS * 1.5 : DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast, dismiss, progress]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' && useToastStore.getState().toast) dismiss();
    });
    return () => subscription.remove();
  }, [dismiss]);

  if (!toast) {
    return (
      <View pointerEvents="none" style={[styles.layer, { top: insets.top + Spacing.two }]}>
        <OfflineBar />
      </View>
    );
  }

  const toneColor =
    toast.tone === 'error'
      ? theme.danger
      : toast.tone === 'success'
        ? theme.success
        : theme.brandOnSurface;
  const icon =
    toast.tone === 'error'
      ? 'alert-circle'
      : toast.tone === 'success'
        ? 'checkmark-circle'
        : 'information-circle';

  return (
    <View pointerEvents="box-none" style={[styles.layer, { top: insets.top + Spacing.two }]}>
      <OfflineBar />
      <Animated.View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          {
            backgroundColor: theme.backgroundSelected,
            opacity: progress,
            transform: [
              { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) },
            ],
          },
        ]}
      >
        <Ionicons name={icon} size={22} color={toneColor} />
        <ThemedText type="small" style={styles.message}>
          {toast.message}
        </ThemedText>
        {toast.action ? (
          <Pressable accessibilityRole="button" hitSlop={14} onPress={pressAction}>
            <ThemedText type="smallBold" themeColor="brandOnSurface">
              {toast.action.label}
            </ThemedText>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    gap: Spacing.two,
    zIndex: 1000,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two + Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.lg,
    boxShadow: Shadow.md,
  },
  message: { flex: 1 },
});
