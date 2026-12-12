import { useState, type ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import { Loader } from '@/components/loader';
import { Avatar } from '@/components/avatar';
import { ActionSheet } from '@/components/action-sheet';
import { photoRemoveAction, photoSourceActions } from '@/lib/photo-source';
import { Button } from '@/components/button';
import { ConversationAvatar } from '@/components/conversation-avatar';
import { IconButton } from '@/components/icon-button';
import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { ListRow } from '@/components/list-row';
import { ScreenBackground } from '@/components/screen-background';
import { Skeleton } from '@/components/skeleton';
import { TextField } from '@/components/text-field';
import { SectionLabel } from '@/components/section-label';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useRealtimeTable } from '@/hooks/use-realtime-table';
import { useTheme } from '@/hooks/use-theme';
import {
  conversationTitle,
  memberName,
  removeMember,
  renameConversation,
  setGroupAvatar,
  type ConversationMember,
} from '@/features/chat/api';
import { confirmDestructive } from '@/lib/confirm';
import { getErrorMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query-keys';
import { showToast, showUndoToast } from '@/store/toast';
import { useConversation, useIsMuted } from '@/features/chat/hooks';
import { openPerson } from '@/store/person-sheet';
import { openReport } from '@/store/report-sheet';
import { confirmLeaveGroup, muteConversation, muteItem } from '@/features/chat/actions';
import { MuteSheet } from '@/features/chat/components/mute-sheet';
import { useUserId } from '@/hooks/use-user-id';
import { pickImage, type ImageSource } from '@/lib/pick-image';
import { ScreenHeader } from '@/components/screen-header';
import { useHeaderReveal } from '@/hooks/use-header-reveal';
import { t } from '@/i18n';

const TITLE_REVEAL_Y = 120;

function byRoleThenName(a: ConversationMember, b: ConversationMember) {
  if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
  return memberName(a).localeCompare(memberName(b), 'sv-SE');
}

type ActionRowProps = {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  destructive?: boolean;
  onPress: () => void;
};

function ActionRow({ label, icon, destructive, onPress }: ActionRowProps) {
  const theme = useTheme();
  return (
    <ListRow
      title={label}
      titleColor={destructive ? 'danger' : undefined}
      onPress={onPress}
      leading={
        <View style={[styles.addIcon, { backgroundColor: theme.backgroundElement }]}>
          <Ionicons name={icon} size={20} color={destructive ? theme.danger : theme.text} />
        </View>
      }
    />
  );
}

export default function GroupInfoScreen() {
  const theme = useTheme();
  const reveal = useHeaderReveal(TITLE_REVEAL_Y);
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [muteOpen, setMuteOpen] = useState(false);

  const { data: conversation, isError } = useConversation(id);
  const muted = useIsMuted(id);

  function refresh() {
    queryClient.invalidateQueries({ queryKey: queryKeys.conversation(id) });
    queryClient.invalidateQueries({ queryKey: queryKeys.conversations(userId) });
  }

  useRealtimeTable({
    channelName: `group-members:${id}`,
    table: 'conversation_members',
    event: '*',
    enabled: !!id,
    onChange: refresh,
  });

  const members = [...(conversation?.conversation_members ?? [])].sort(byRoleThenName);
  const amAdmin = members.some((member) => member.user_id === userId && member.role === 'admin');
  const title = conversation && userId ? conversationTitle(conversation, userId) : '';

  async function saveName() {
    if (!id) return;
    setNameError(null);
    setBusy('rename');
    try {
      await renameConversation(id, name);
      setEditing(false);
      refresh();
    } catch (error) {
      setNameError(getErrorMessage(error));
    } finally {
      setBusy(null);
    }
  }

  async function changePhoto(uri: string | null) {
    if (!id) return;
    setBusy('photo');
    try {
      await setGroupAvatar(id, uri);
      refresh();
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    } finally {
      setBusy(null);
    }
  }

  async function pickPhoto(source: ImageSource) {
    const uri = await pickImage({ aspect: [1, 1], source });
    if (!uri) return;
    await changePhoto(uri);
  }

  function removePhoto() {
    if (!id || !conversation) return;
    const key = queryKeys.conversation(id);
    queryClient.setQueryData<typeof conversation>(key, (current) =>
      current ? { ...current, avatar_path: null } : current,
    );
    showUndoToast({
      message: t('group.photoRemoved'),
      onUndo: refresh,
      onCommit: () => changePhoto(null),
    });
  }

  async function handleRemove(member: ConversationMember) {
    if (!id) return;
    const ok = await confirmDestructive({
      title: t('group.removeTitle', { name: memberName(member) }),
      message: t('group.removeMessage', { name: memberName(member) }),
      confirmLabel: t('common.remove'),
      icon: 'person-remove-outline',
    });
    if (!ok) return;
    setBusy(member.user_id);
    try {
      await removeMember(id, member.user_id);
      refresh();
    } catch (error) {
      showToast({ tone: 'error', message: getErrorMessage(error) });
    } finally {
      setBusy(null);
    }
  }

  async function handleLeave() {
    if (!id) return;
    if (await confirmLeaveGroup(queryClient, userId, id, title)) router.dismissTo('/chat');
  }

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={title || t('group.info')} titleVisible={reveal.revealed} />

        <KeyboardAvoider style={styles.container}>
          <ScrollView
            onScroll={reveal.onScroll}
            scrollEventThrottle={reveal.scrollEventThrottle}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {isError ? (
              <ThemedText themeColor="textSecondary" style={styles.center}>
                {t('group.notMember')}
              </ThemedText>
            ) : !conversation ? (
              <View style={styles.hero}>
                <Skeleton width={88} height={88} radius={44} />
                <Skeleton width={160} height={22} />
              </View>
            ) : (
              <>
                <View style={styles.hero}>
                  <View>
                    <ConversationAvatar conversation={conversation} myUserId={userId!} size={88} />
                    {busy === 'photo' ? (
                      <View style={[styles.photoBusy, { backgroundColor: theme.scrim }]}>
                        <Loader color={theme.text} />
                      </View>
                    ) : null}
                    <View style={styles.photoBadge}>
                      <IconButton
                        icon="camera"
                        variant="brand"
                        size={Spacing.five}
                        accessibilityLabel={t('group.changePhoto')}
                        disabled={busy === 'photo'}
                        onPress={() => setPhotoSheet(true)}
                      />
                    </View>
                  </View>
                  <ThemedText type="subtitle" style={styles.center}>
                    {title}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {t('words.members', { n: members.length })}
                  </ThemedText>
                </View>

                {editing ? (
                  <View style={styles.editRow}>
                    <TextField
                      label={t('group.name')}
                      value={name}
                      onChangeText={setName}
                      maxLength={40}
                      autoFocus
                      error={nameError}
                      onSubmitEditing={saveName}
                    />
                    <View style={styles.editActions}>
                      <View style={styles.flex}>
                        <Button
                          label={t('common.cancel')}
                          variant="secondary"
                          onPress={() => {
                            setEditing(false);
                            setNameError(null);
                          }}
                        />
                      </View>
                      <View style={styles.flex}>
                        <Button
                          label={t('common.save')}
                          loading={busy === 'rename'}
                          onPress={saveName}
                        />
                      </View>
                    </View>
                  </View>
                ) : (
                  <View style={[styles.field, { backgroundColor: theme.backgroundElement }]}>
                    <View style={styles.flex}>
                      <ThemedText type="headline">{t('group.name')}</ThemedText>
                    </View>
                    <Button
                      label={t('group.edit')}
                      size="sm"
                      variant="secondary"
                      onPress={() => {
                        setName(conversation.name ?? '');
                        setEditing(true);
                      }}
                    />
                  </View>
                )}

                <View style={styles.members}>
                  <SectionLabel style={styles.sectionLabel}>{t('group.members')}</SectionLabel>
                  <ListRow
                    title={t('words.addMembers')}
                    subtitle={t('group.friendsOnly')}
                    leading={
                      <View style={[styles.addIcon, { backgroundColor: theme.backgroundElement }]}>
                        <Ionicons name="person-add-outline" size={20} color={theme.text} />
                      </View>
                    }
                    onPress={() => router.push({ pathname: '/group/add-members', params: { id } })}
                  />
                  {members.map((member) => {
                    const isMe = member.user_id === userId;
                    return (
                      <ListRow
                        key={member.user_id}
                        title={
                          isMe
                            ? t('group.meName', { name: memberName(member) })
                            : memberName(member)
                        }
                        subtitle={member.profiles ? `@${member.profiles.username}` : undefined}
                        onPress={isMe ? undefined : () => openPerson(member.user_id)}
                        leading={
                          <Avatar
                            name={memberName(member)}
                            avatarPath={member.profiles?.avatar_url ?? null}
                            size={44}
                          />
                        }
                        trailing={
                          member.role === 'admin' ? (
                            <View style={[styles.badge, { backgroundColor: `${theme.brand}2E` }]}>
                              <ThemedText type="caption" themeColor="brandOnSurface">
                                {t('group.admin')}
                              </ThemedText>
                            </View>
                          ) : amAdmin && !isMe ? (
                            <Button
                              label={t('common.remove')}
                              size="sm"
                              variant="ghost"
                              tone="danger"
                              loading={busy === member.user_id}
                              onPress={() => handleRemove(member)}
                            />
                          ) : null
                        }
                      />
                    );
                  })}
                </View>

                <View style={styles.members}>
                  <ActionRow
                    {...muteItem(
                      muted,
                      () => setMuteOpen(true),
                      () => muteConversation(queryClient, userId, conversation.id, null),
                    )}
                  />
                  <ActionRow
                    label={t('group.report')}
                    icon="flag-outline"
                    onPress={() =>
                      openReport({
                        type: 'conversation',
                        id: conversation.id,
                        userId: null,
                        name: null,
                      })
                    }
                  />
                  <ActionRow
                    label={t('words.leaveGroup')}
                    icon="exit-outline"
                    destructive
                    onPress={handleLeave}
                  />
                </View>
              </>
            )}
          </ScrollView>
        </KeyboardAvoider>

        <ActionSheet
          visible={photoSheet}
          title={t('group.photo')}
          onClose={() => setPhotoSheet(false)}
          actions={[
            ...photoSourceActions(pickPhoto),
            ...(conversation?.avatar_path ? [photoRemoveAction(removePhoto)] : []),
          ]}
        />
        <MuteSheet
          conversationId={muteOpen ? (id ?? null) : null}
          onClose={() => setMuteOpen(false)}
        />
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.four },
  hero: { alignItems: 'center', gap: Spacing.two },
  photoBadge: { position: 'absolute', right: -Spacing.one, bottom: -Spacing.one },
  photoBusy: {
    ...StyleSheet.absoluteFill,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.one,
    paddingVertical: Spacing.two,
    borderRadius: Radius.lg,
  },
  editRow: { gap: Spacing.three },
  editActions: { flexDirection: 'row', gap: Spacing.two },
  members: { marginHorizontal: -Spacing.three },
  sectionLabel: {
    paddingBottom: Spacing.one,
    paddingHorizontal: Spacing.three,
  },
  badge: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Radius.pill,
  },
  addIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
