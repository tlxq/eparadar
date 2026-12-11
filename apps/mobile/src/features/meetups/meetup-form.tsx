import { useMemo, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { ModalHeader } from '@/components/modal-header';
import { KeyboardAvoider } from '@/components/keyboard-avoider';
import { ScreenBackground } from '@/components/screen-background';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { sentenceStart, t } from '@/i18n';
import { Spacing } from '@/constants/theme';
import { MEETUP_VIBES, type MeetupVibe } from '@/features/map/map-icons';
import { TimePickerSheet } from '@/features/meetups/time-picker-sheet';
import {
  exactTimeText,
  isPickableTime,
  quickTimeToDate,
  type QuickTimeOption,
} from '@/features/meetups/time';
import { useTheme } from '@/hooks/use-theme';
import { confirm, confirmDestructive } from '@/lib/confirm';
import { HOUR_MS } from '@/lib/time';

const TIME_OPTIONS: { value: QuickTimeOption; label: string }[] = [
  { value: 'tonight', label: sentenceStart(t('days.tonight')) },
  { value: 'tomorrow', label: sentenceStart(t('days.tomorrow')) },
  { value: 'weekend', label: t('meetupForm.weekend') },
];

const DESCRIPTION_MAX = 300;
const DESCRIPTION_COUNT_FROM = 250;

type MeetupFormValues = {
  vibe: MeetupVibe;
  title: string;
  description: string;
  startsAt: Date;
};

type TimeChoice = QuickTimeOption | 'custom';

type MeetupFormProps = {
  heading: string;
  submitLabel: string;
  pending: boolean;
  initial?: MeetupFormValues;
  initialVibe?: MeetupVibe;
  onMove?: () => void;
  onSubmit: (values: MeetupFormValues) => Promise<boolean>;
};

function firstQuickTime(now: Date): { choice: TimeChoice; date: Date } {
  for (const option of TIME_OPTIONS) {
    const date = quickTimeToDate(option.value, now);
    if (date) return { choice: option.value, date };
  }
  return { choice: 'custom', date: new Date(now.getTime() + HOUR_MS) };
}

export function MeetupForm({
  heading,
  submitLabel,
  pending,
  initial,
  initialVibe,
  onMove,
  onSubmit,
}: MeetupFormProps) {
  const theme = useTheme();
  const now = useMemo(() => new Date(), []);
  const quickTimes = useMemo(
    () =>
      TIME_OPTIONS.map((option) => ({
        ...option,
        date: quickTimeToDate(option.value, now),
      })).filter((option): option is typeof option & { date: Date } => option.date !== null),
    [now],
  );

  const [vibe, setVibe] = useState<MeetupVibe>(initial?.vibe ?? initialVibe ?? 'cruising');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [time, setTime] = useState<{ choice: TimeChoice; date: Date }>(() =>
    initial ? { choice: 'custom', date: initial.startsAt } : firstQuickTime(now),
  );
  const titleInput = useRef<TextInputInstance>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [timeError, setTimeError] = useState<string | null>(null);

  const navigation = useNavigation();
  const [baseline] = useState(() => ({
    vibe,
    title,
    description,
    time: time.date.getTime(),
  }));
  const leaving = useRef(false);
  const dirty =
    vibe !== baseline.vibe ||
    title !== baseline.title ||
    description !== baseline.description ||
    time.date.getTime() !== baseline.time;

  usePreventRemove(dirty, ({ data }) => {
    if (leaving.current) {
      navigation.dispatch(data.action);
      return;
    }
    confirmDestructive({
      title: t('meetupForm.discardTitle'),
      message: t('meetupForm.discardMessage'),
      confirmLabel: t('meetupForm.discard'),
      cancelLabel: t('meetupForm.keepEditing'),
    }).then((ok) => {
      if (ok) navigation.dispatch(data.action);
    });
  });

  const handleSubmit = async (thenMove = false) => {
    if (!title.trim()) {
      setTitleError(t('meetupForm.nameMissing'));
      titleInput.current?.focus();
      return;
    }
    const timeChanged = !initial || time.date.getTime() !== initial.startsAt.getTime();
    if (timeChanged && !isPickableTime(time.date)) {
      setTimeError(t('meetupForm.timePassed'));
      return;
    }
    const saved = await onSubmit({
      vibe,
      title: title.trim(),
      description: description.trim(),
      startsAt: time.date,
    });
    if (!saved) return;
    leaving.current = true;
    if (thenMove && onMove) onMove();
    else router.back();
  };

  const handleMove = async () => {
    if (!onMove) return;
    if (!dirty) {
      onMove();
      return;
    }
    const ok = await confirm({
      title: t('meetupForm.moveTitle'),
      message: t('meetupForm.moveMessage'),
      confirmLabel: t('meetupForm.saveAndMove'),
    });
    if (ok) handleSubmit(true);
  };

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container}>
        <KeyboardAvoider style={styles.container}>
          <ModalHeader title={heading} />

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.section}>
              <ThemedText type="smallBold">{t('meetupForm.what')}</ThemedText>
              <View style={styles.chipRow} accessibilityRole="radiogroup">
                {MEETUP_VIBES.map((item) => (
                  <Chip
                    key={item.key}
                    role="radio"
                    label={item.label}
                    selected={item.key === vibe}
                    onPress={() => setVibe(item.key)}
                  />
                ))}
              </View>
            </View>

            <TextField
              ref={titleInput}
              label={t('meetupForm.name')}
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (titleError) setTitleError(null);
              }}
              maxLength={60}
              error={titleError}
            />

            <View style={styles.section}>
              <ThemedText type="smallBold">{t('meetupForm.when')}</ThemedText>
              <View style={styles.timeRow} accessibilityRole="radiogroup">
                {quickTimes.map((option) => (
                  <Chip
                    key={option.value}
                    role="radio"
                    label={option.label}
                    selected={time.choice === option.value}
                    onPress={() => {
                      setTimeError(null);
                      setTime({ choice: option.value, date: option.date });
                    }}
                  />
                ))}
                <Chip
                  role="radio"
                  label={t('meetupForm.pickTime')}
                  selected={time.choice === 'custom'}
                  leading={(_, color) => <Ionicons name="time-outline" size={16} color={color} />}
                  onPress={() => setPickerOpen(true)}
                />
              </View>
              <ThemedText
                type="smallBold"
                themeColor={timeError ? 'danger' : 'textSecondary'}
                accessibilityLiveRegion="polite"
              >
                {timeError ?? exactTimeText(time.date)}
              </ThemedText>
            </View>

            <TextField
              label={t('meetupForm.description')}
              value={description}
              onChangeText={setDescription}
              maxLength={DESCRIPTION_MAX}
              multiline
              hint={
                description.length >= DESCRIPTION_COUNT_FROM
                  ? `${description.length}/${DESCRIPTION_MAX}`
                  : undefined
              }
            />

            {onMove ? (
              <View style={styles.section}>
                <ThemedText type="smallBold">{t('meetupForm.place')}</ThemedText>
                <Button
                  label={t('meetupForm.move')}
                  icon="move-outline"
                  variant="secondary"
                  onPress={handleMove}
                />
              </View>
            ) : null}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.separator }]}>
            <Button label={submitLabel} onPress={() => handleSubmit()} loading={pending} />
          </View>
        </KeyboardAvoider>
      </SafeAreaView>
      {pickerOpen ? (
        <TimePickerSheet
          value={time.date}
          onClose={() => setPickerOpen(false)}
          onPick={(date) => {
            setPickerOpen(false);
            setTimeError(null);
            setTime({ choice: 'custom', date });
          }}
        />
      ) : null}
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  body: { padding: Spacing.three, gap: Spacing.four },
  section: { gap: Spacing.two },
  chipRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  timeRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  footer: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
