import { StyleSheet, View } from 'react-native';

import { Tappable } from '@/components/tappable';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { quoteLabel, quoteName, quoteText, type QuoteState } from '@/features/chat/reply';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

const ACCENT_WIDTH = Spacing.one;

export function ReplyQuote({
  state,
  myUserId,
  onPress,
}: {
  state: QuoteState;
  myUserId: string | undefined;
  onPress: (originalId: string, loaded: boolean) => void;
}) {
  const theme = useTheme();
  if (state.kind === 'none') return null;

  if (state.kind === 'gone' || state.kind === 'unknown') {
    const gone = state.kind === 'gone';
    return (
      <View
        style={[styles.quote, { backgroundColor: theme.backgroundSelected }]}
        accessible
        accessibilityLabel={t(gone ? 'chat.quoteGoneLabel' : 'chat.quoteUnknown')}
      >
        <View style={[styles.accent, { backgroundColor: theme.textSecondary }]} />
        <ThemedText type="caption" themeColor="textSecondary" style={styles.text}>
          {t(gone ? 'chat.quoteGone' : 'chat.quoteUnknown')}
        </ThemedText>
      </View>
    );
  }

  const { quote, loaded } = state;
  const name = quoteName(quote.sender_id, quote.sender?.display_name, myUserId);
  const text = quoteText(quote);
  return (
    <Tappable
      accessibilityLabel={quoteLabel(quote, myUserId)}
      accessibilityHint={t('chat.quoteHint')}
      onPress={() => onPress(quote.id, loaded)}
      style={[styles.quote, { backgroundColor: theme.backgroundSelected }]}
    >
      <View style={[styles.accent, { backgroundColor: theme.brand }]} />
      <View style={styles.text}>
        <ThemedText type="captionBold" numberOfLines={1}>
          {name}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
          {text}
        </ThemedText>
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  quote: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
    paddingRight: Spacing.two,
    paddingLeft: Spacing.one,
    borderRadius: Radius.md,
    overflow: 'hidden',
    maxWidth: '100%',
  },
  accent: { width: ACCENT_WIDTH, borderRadius: Radius.pill },
  text: { flexShrink: 1 },
});
