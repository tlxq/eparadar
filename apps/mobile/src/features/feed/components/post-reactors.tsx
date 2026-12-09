import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { REACTIONS } from '@/constants/reactions';
import { Spacing, Typography } from '@/constants/theme';
import { useUserId } from '@/hooks/use-user-id';
import { type Post } from '@/features/feed/api';

export function PostReactors({ post }: { post: Post }) {
  const userId = useUserId();
  const groups = REACTIONS.map((emoji) => ({
    emoji,
    people: post.reactions.filter((reaction) => reaction.emoji === emoji),
  })).filter((group) => group.people.length > 0);

  return (
    <View style={styles.list}>
      <ThemedText type="headline" accessibilityRole="header">
        {t('reactors.title')}
      </ThemedText>
      {groups.length === 0 ? (
        <ThemedText themeColor="textSecondary">{t('reactions.none')}</ThemedText>
      ) : (
        groups.map((group) => (
          <View key={group.emoji} style={styles.group}>
            <ThemedText
              style={Typography.emoji}
            >{`${group.emoji} ${group.people.length}`}</ThemedText>
            {group.people.map((reaction) => {
              const name =
                reaction.user_id === userId
                  ? t('words.you')
                  : (reaction.profile?.display_name ?? t('words.unknownUser'));
              return (
                <View
                  key={reaction.user_id}
                  style={styles.row}
                  accessible
                  accessibilityLabel={`${name} ${group.emoji}`}
                >
                  <Avatar name={name} avatarPath={reaction.profile?.avatar_url ?? null} size={36} />
                  <ThemedText type="headline" numberOfLines={1} style={styles.name}>
                    {name}
                  </ThemedText>
                </View>
              );
            })}
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.three, padding: Spacing.three },
  group: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, minHeight: 48 },
  name: { flex: 1 },
});
