import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { FormSheet } from '@/components/form-sheet';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { t } from '@/i18n';
import { Radius } from '@/constants/theme';
import { SettingsGroup, SwitchRow } from '@/features/profile/components/settings-rows';
import { reportProblem } from '@/features/problem-report/api';
import { showsFriendsOnMap } from '@/features/problem-report/context';
import { useShakeToReport } from '@/features/problem-report/use-shake-to-report';
import { useTheme } from '@/hooks/use-theme';
import { useUserId } from '@/hooks/use-user-id';
import { getErrorMessage } from '@/lib/errors';
import { successHaptic } from '@/lib/haptics';
import { pickImage } from '@/lib/pick-image';
import { type ProblemReportDraft, useProblemReportStore } from '@/store/problem-report';
import { showToast } from '@/store/toast';

export function ProblemReportHost() {
  useShakeToReport();
  const draft = useProblemReportStore((state) => state.draft);
  const close = useProblemReportStore((state) => state.close);
  if (!draft) return null;
  return <ProblemReportSheet draft={draft} onClose={close} />;
}

function ProblemReportSheet({
  draft,
  onClose,
}: {
  draft: ProblemReportDraft;
  onClose: () => void;
}) {
  const theme = useTheme();
  const userId = useUserId();
  const [message, setMessage] = useState('');
  const [picture, setPicture] = useState<string | null>(draft.screenshotUri);
  const [withPicture, setWithPicture] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSend = !!message.trim() && !sending && !!userId;
  const fromShake = draft.source === 'shake';

  async function togglePicture(value: boolean) {
    if (value && !fromShake) {
      const uri = await pickImage({ source: 'library' });
      if (!uri) return;
      setPicture(uri);
    }
    setWithPicture(value);
  }

  async function submit() {
    if (!userId) return;
    setSending(true);
    setError(null);
    try {
      await reportProblem({
        userId,
        message: message.trim(),
        screen: draft.screen,
        screenshotUri: withPicture ? picture : null,
      });
    } catch (caught) {
      setSending(false);
      setError(getErrorMessage(caught));
      return;
    }
    successHaptic();
    onClose();
    showToast({ tone: 'success', message: t('problemReport.sent') });
  }

  const pictureShown = withPicture && !!picture;
  const warnFriends = pictureShown && fromShake && showsFriendsOnMap(draft.screen);

  function changeMessage(text: string) {
    setMessage(text);
    setError(null);
  }

  return (
    <FormSheet
      title={t('settings.reportProblem')}
      onClose={onClose}
      action={{
        label: sending ? t('problemReport.sending') : t('report.send'),
        onPress: submit,
        loading: sending,
        disabled: !canSend,
      }}
    >
      <TextField
        testID="problem-message"
        label={t('problemReport.what')}
        value={message}
        onChangeText={changeMessage}
        error={error}
        multiline
        maxLength={1000}
        autoFocus
      />
      {fromShake && !picture ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {t('problemReport.noScreenshot')}
        </ThemedText>
      ) : (
        <SettingsGroup>
          <SwitchRow
            testID="problem-picture"
            title={t('problemReport.withPicture')}
            hint={fromShake ? t('problemReport.shakeHint') : t('problemReport.pickHint')}
            value={withPicture}
            onValueChange={togglePicture}
            disabled={sending}
          />
        </SettingsGroup>
      )}
      {warnFriends ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {t('problemReport.friendsWarning')}
        </ThemedText>
      ) : null}
      {pictureShown ? (
        <Image
          source={{ uri: picture }}
          contentFit="contain"
          accessibilityLabel={t('problemReport.picture')}
          style={[styles.picture, { backgroundColor: theme.backgroundElement }]}
        />
      ) : null}
      <ThemedText type="caption" themeColor="textSecondary">
        {t('problemReport.included')}
      </ThemedText>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  picture: { width: '100%', height: 320, borderRadius: Radius.md },
});
