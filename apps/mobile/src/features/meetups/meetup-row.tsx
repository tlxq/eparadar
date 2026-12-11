import { StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { ListRow } from '@/components/list-row';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { meetupVibe } from '@/features/map/map-icons';
import { type Meetup } from '@/features/meetups/api';
import { formatMeetupTime } from '@/features/meetups/time';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';

export function MeetupRow({ meetup, onPress }: { meetup: Meetup; onPress: () => void }) {
  const theme = useTheme();
  const vibe = meetupVibe(meetup.vibe);
  return (
    <ListRow
      title={meetup.title}
      subtitle={`${vibe.label} · ${formatMeetupTime(meetup.starts_at)}`}
      leading={
        <View style={[styles.icon, { backgroundColor: theme.backgroundElement }]}>
          <SvgXml xml={vibe.icon} width={24} height={24} />
        </View>
      }
      trailing={
        meetup.interest_count > 0 ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {t('meetup.interested', { n: meetup.interest_count })}
          </ThemedText>
        ) : null
      }
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  icon: {
    width: Spacing.fiveHalf,
    height: Spacing.fiveHalf,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
