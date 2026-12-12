import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ModalHeader } from '@/components/modal-header';
import { ScreenBackground } from '@/components/screen-background';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { AddFriendPanel } from '@/features/friends/components/add-friend-panel';
import { useFriendCode } from '@/features/friends/components/friend-code-card';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export default function AddFriendScreen() {
  const theme = useTheme();
  const friendCode = useFriendCode();

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ModalHeader title={t('words.addFriend')} leading="close" />
        <ScrollView contentContainerStyle={styles.content}>
          <AddFriendPanel friendCode={friendCode} />
          <View style={[styles.note, { backgroundColor: theme.backgroundElement }]}>
            <Ionicons name="shield-checkmark-outline" size={20} color={theme.brandOnSurface} />
            <ThemedText type="small" themeColor="textSecondary" style={styles.noteText}>
              {t('friendCode.note')}
            </ThemedText>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button
            label={t('friendCode.newCode')}
            icon="arrow-clockwise"
            variant="ghost"
            loading={friendCode.renewing}
            onPress={friendCode.renew}
          />
        </View>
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
  footer: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.two },
});
