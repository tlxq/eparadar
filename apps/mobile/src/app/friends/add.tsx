import { Icon } from '@/components/icon';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ModalHeader } from '@/components/modal-header';
import { ScreenBackground } from '@/components/screen-background';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { AddFriendPanel } from '@/features/friends/components/add-friend-panel';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export default function AddFriendScreen() {
  const theme = useTheme();

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ModalHeader title={t('words.addFriend')} leading="close" />
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <AddFriendPanel />
          <View style={[styles.note, { backgroundColor: theme.backgroundElement }]}>
            <Icon name="shield-check" size={20} color={theme.brandOnSurface} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.noteText}>
              {t('addFriend.note')}
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: Spacing.three },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.lg,
  },
  noteText: { flex: 1 },
});
