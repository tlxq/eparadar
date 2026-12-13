import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { DropdownButton } from '@/components/dropdown-menu';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useModerationItems } from '@/features/moderation/use-moderation-items';
import { useAnswerMeetupInvite } from '@/features/meetups/hooks';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

type InviteCardProps = {
  meetupId: string;
  creatorId: string;
  creatorName: string;
  myUserId: string | undefined;
  onBlocked: () => void;
};

export function InviteCard({
  meetupId,
  creatorId,
  creatorName,
  myUserId,
  onBlocked,
}: InviteCardProps) {
  const theme = useTheme();
  const moderationItems = useModerationItems();
  const answer = useAnswerMeetupInvite(meetupId, myUserId);

  const items = moderationItems({
    report: { type: 'meetup', id: meetupId, userId: creatorId, name: creatorName },
    reportLabel: t('meetup.report'),
    blockLabel: `${t('common.block')} ${creatorName}`,
    onBlocked,
  });

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.header}>
        <View style={styles.text}>
          <ThemedText type="headline">{t('meetupInvite.cardTitle')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('meetupInvite.cardMessage')}
          </ThemedText>
        </View>
        <DropdownButton items={items} accessibilityLabel={t('meetupInvite.more')} />
      </View>
      <View style={styles.buttons}>
        <View style={styles.button}>
          <Button
            label={t('meetup.imInterested')}
            icon="check-circle"
            onPress={() => answer.mutate(true)}
            disabled={answer.isPending}
          />
        </View>
        <View style={styles.button}>
          <Button
            label={t('meetupInvite.decline')}
            variant="secondary"
            onPress={() => answer.mutate(false)}
            disabled={answer.isPending}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, padding: Spacing.three, gap: Spacing.three },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  text: { flex: 1, gap: Spacing.half },
  buttons: { flexDirection: 'row', gap: Spacing.two },
  button: { flex: 1 },
});
