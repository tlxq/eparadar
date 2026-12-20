import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { IconButton } from '@/components/icon-button';
import { ListRow } from '@/components/list-row';
import { SectionLabel } from '@/components/section-label';
import { Spacing } from '@/constants/theme';
import { useHideSuggestion, useSuggestedPolare } from '@/features/friends/hooks';
import { t } from '@/i18n';
import { useWithoutPendingRemovals } from '@/store/pending-removals';
import { openProfile } from '@/store/person-sheet';

const AVATAR_SIZE = 52;

export function SuggestedPolare() {
  const data = useWithoutPendingRemovals(useSuggestedPolare().data);
  const hide = useHideSuggestion();
  if (!data || data.length === 0) return null;

  return (
    <View style={styles.section}>
      <SectionLabel style={styles.label}>{t('friends.suggested')}</SectionLabel>
      {data.map((person) => {
        const mutual = t('friends.suggestedMutual', {
          count: person.mutual_count,
          what: t('counts.mutualFriends', { count: person.mutual_count }),
        });
        return (
          <ListRow
            key={person.id}
            title={person.display_name}
            subtitle={`@${person.username} · ${mutual}`}
            accessibilityLabel={t('friends.suggestedOpen', {
              name: person.display_name,
              mutual,
            })}
            onPress={() => openProfile(person.id)}
            action={
              <IconButton
                icon="x"
                variant="plain"
                accessibilityLabel={t('friends.suggestionHide', { name: person.display_name })}
                onPress={() => hide(person)}
              />
            }
            leading={
              <Avatar
                name={person.display_name}
                avatarPath={person.avatar_url}
                size={AVATAR_SIZE}
              />
            }
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: Spacing.three },
  label: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
});
