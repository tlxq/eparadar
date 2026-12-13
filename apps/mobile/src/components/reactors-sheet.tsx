import { ScrollView, StyleSheet, View } from 'react-native';

import { ActionSheet } from '@/components/action-sheet';
import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Spacing, Typography } from '@/constants/theme';

export type Reactor = {
  userId: string;
  name: string;
  avatarPath: string | null | undefined;
  emoji: string;
};

type ReactorsSheetProps = {
  reactors: Reactor[] | null;
  onClose: () => void;
};

export function ReactorsSheet({ reactors, onClose }: ReactorsSheetProps) {
  return (
    <ActionSheet
      visible={!!reactors}
      onClose={onClose}
      actions={[]}
      header={
        <View style={styles.list}>
          <ThemedText type="caption" themeColor="textSecondary" style={styles.title}>
            {t('reactors.title')}
          </ThemedText>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.rows}>
            {(reactors ?? []).map((reactor) => (
              <View
                key={reactor.userId}
                style={styles.row}
                accessible
                accessibilityLabel={`${reactor.name} ${reactor.emoji}`}
              >
                <Avatar name={reactor.name} avatarPath={reactor.avatarPath} size={36} />
                <ThemedText type="headline" style={styles.name} numberOfLines={1}>
                  {reactor.name}
                </ThemedText>
                <ThemedText style={Typography.emoji}>{reactor.emoji}</ThemedText>
              </View>
            ))}
          </ScrollView>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.two, paddingHorizontal: Spacing.two, paddingBottom: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 48 },
  scroll: { maxHeight: 360 },
  rows: { gap: Spacing.two },
  name: { flex: 1 },
  title: { textAlign: 'center' },
});
