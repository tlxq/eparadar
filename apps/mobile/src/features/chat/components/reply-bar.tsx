import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/icon-button';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import type { Message } from '@/features/chat/api';
import { quoteText, replyBarName } from '@/features/chat/reply';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

const CLOSE_SIZE = 48;
const ACCENT_WIDTH = Spacing.one;

export function ReplyBar({
  message,
  myUserId,
  onClose,
}: {
  message: Message;
  myUserId: string | undefined;
  onClose: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
      <View style={[styles.accent, { backgroundColor: theme.brand }]} />
      <View style={styles.text} accessible accessibilityLiveRegion="polite">
        <ThemedText type="captionBold" numberOfLines={1}>
          {replyBarName(message, myUserId)}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {quoteText(message)}
        </ThemedText>
      </View>
      <IconButton
        icon="x"
        variant="plain"
        size={CLOSE_SIZE}
        accessibilityLabel={t('chat.cancelReply')}
        onPress={onClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    paddingLeft: Spacing.two,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  accent: { alignSelf: 'stretch', width: ACCENT_WIDTH, borderRadius: Radius.pill },
  text: { flex: 1, paddingVertical: Spacing.two },
});
