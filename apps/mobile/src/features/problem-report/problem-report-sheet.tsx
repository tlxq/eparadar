import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { FormSheet } from '@/components/form-sheet';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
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
    showToast({ tone: 'success', message: 'Tack! Rapporten är skickad.' });
  }

  const pictureShown = withPicture && !!picture;
  const warnFriends = pictureShown && fromShake && showsFriendsOnMap(draft.screen);

  function changeMessage(text: string) {
    setMessage(text);
    setError(null);
  }

  return (
    <FormSheet
      title="Rapportera ett problem"
      onClose={onClose}
      action={{
        label: sending ? 'Skickar…' : 'Skicka',
        onPress: submit,
        loading: sending,
        disabled: !canSend,
      }}
    >
      <TextField
        testID="problem-message"
        label="Vad hände?"
        value={message}
        onChangeText={changeMessage}
        error={error}
        multiline
        maxLength={1000}
        autoFocus
      />
      {fromShake && !picture ? (
        <ThemedText type="caption" themeColor="textSecondary">
          Kunde inte ta en bild av skärmen. Du kan skicka rapporten utan bild.
        </ThemedText>
      ) : (
        <SettingsGroup>
          <SwitchRow
            testID="problem-picture"
            title="Skicka med en bild"
            hint={
              fromShake
                ? 'En bild av skärmen du skakade på. Du ser den innan du skickar.'
                : 'Du väljer en bild från telefonen när du slår på.'
            }
            value={withPicture}
            onValueChange={togglePicture}
            disabled={sending}
          />
        </SettingsGroup>
      )}
      {warnFriends ? (
        <ThemedText type="caption" themeColor="textSecondary">
          Bilden visar var dina kompisar är. Slå av Skicka med en bild om du inte vill skicka den.
        </ThemedText>
      ) : null}
      {pictureShown ? (
        <Image
          source={{ uri: picture }}
          contentFit="contain"
          accessibilityLabel="Bilden som skickas med"
          style={[styles.picture, { backgroundColor: theme.backgroundElement }]}
        />
      ) : null}
      <ThemedText type="caption" themeColor="textSecondary">
        Med rapporten följer appversion, telefonmodell och vilken skärm du var på.
      </ThemedText>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  picture: { width: '100%', height: 320, borderRadius: Radius.md },
});
