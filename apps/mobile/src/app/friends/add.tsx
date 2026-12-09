import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ModalHeader } from '@/components/modal-header';
import { ScreenBackground } from '@/components/screen-background';
import { ThemedText } from '@/components/themed-text';
import { AddTiles } from '@/features/friends/components/add-tiles';
import { t } from '@/i18n';
import { Spacing } from '@/constants/theme';

export default function AddFriendScreen() {
  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <ModalHeader title={t('words.addFriend')} leading="close" />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.intro}>
            <AddTiles />
            <ThemedText type="small" themeColor="textSecondary" style={styles.introCopy}>
              {t('addFriends.onlyMet')}
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  intro: { gap: Spacing.three },
  introCopy: { textAlign: 'center' },
});
