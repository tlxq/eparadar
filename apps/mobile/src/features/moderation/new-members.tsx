import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ListRow } from '@/components/list-row';
import { SectionLabel } from '@/components/section-label';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { friendProfile } from '@/features/friends/api';
import { useFriends, useOutgoingRequests, useSendFriendRequest } from '@/features/friends/hooks';
import { type NewMember } from '@/features/moderation/api';
import { useNewMembers } from '@/features/moderation/admin';
import { useUserId } from '@/hooks/use-user-id';
import { t } from '@/i18n';
import { formatPostAge } from '@/lib/time';
import { openProfile } from '@/store/person-sheet';

const AVATAR_SIZE = 44;

type MemberStatus = 'friend' | 'sent' | 'none';

function MemberAction({ member, status }: { member: NewMember; status: MemberStatus }) {
  const send = useSendFriendRequest();
  if (status === 'friend')
    return (
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('admin.isFriend')}
      </ThemedText>
    );
  if (status === 'sent' || send.isSuccess)
    return (
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('admin.requestSent')}
      </ThemedText>
    );
  return (
    <Button
      label={t('admin.addFriend')}
      accessibilityLabel={t('admin.addFriendLabel', { name: member.display_name })}
      icon="user-plus"
      size="sm"
      variant="secondary"
      loading={send.isPending}
      onPress={() => send.mutate({ userId: member.id, name: member.display_name })}
    />
  );
}

export function NewMembers() {
  const me = useUserId();
  const { data: members } = useNewMembers();
  const { data: friends } = useFriends();
  const { data: outgoing } = useOutgoingRequests();

  const friendIds = new Set((friends ?? []).map((f) => friendProfile(f, me ?? '').id));
  const sentIds = new Set((outgoing ?? []).map((r) => r.addressee_id));
  const others = (members ?? []).filter((m) => m.id !== me);

  function statusOf(id: string): MemberStatus {
    if (friendIds.has(id)) return 'friend';
    if (sentIds.has(id)) return 'sent';
    return 'none';
  }

  return (
    <View style={styles.section}>
      <SectionLabel>{t('admin.newMembers')}</SectionLabel>
      {others.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('admin.noNewMembers')}
        </ThemedText>
      ) : (
        others.map((member) => (
          <ListRow
            key={member.id}
            title={member.display_name}
            subtitle={`@${member.username} · ${formatPostAge(member.created_at)}`}
            leading={
              <Avatar
                name={member.display_name}
                avatarPath={member.avatar_url}
                size={AVATAR_SIZE}
              />
            }
            action={<MemberAction member={member} status={statusOf(member.id)} />}
            onPress={() => openProfile(member.id)}
            accessibilityLabel={member.display_name}
          />
        ))
      )}
      <SectionLabel>{t('admin.reportsTitle')}</SectionLabel>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.two },
});
