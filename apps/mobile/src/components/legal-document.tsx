import { sectionId, type LegalBlock, type LegalDocument } from '@eparadar/legal';
import { useRef } from 'react';
import {
  AccessibilityInfo,
  findNodeHandle,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  type HostInstance,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenBackground } from '@/components/screen-background';
import { ScreenHeader } from '@/components/screen-header';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useMotion } from '@/hooks/use-motion';
import { useTheme } from '@/hooks/use-theme';
import { t } from '@/i18n';
import { PICTURE_RUN } from '@/lib/app-env';

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') {
    return <ThemedText type="paragraph">{block}</ThemedText>;
  }
  return (
    <View style={styles.list}>
      {block.map((item) => (
        <View key={item} style={styles.item}>
          <ThemedText type="paragraph">•</ThemedText>
          <ThemedText type="paragraph" style={styles.itemText}>
            {item}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

export function LegalDocumentView({ doc }: { doc: LegalDocument }) {
  const theme = useTheme();
  const { reduced: reducedMotion } = useMotion();
  const scroll = useRef<ScrollViewInstance>(null);
  const offsets = useRef(new Map<string, number>());
  const headings = useRef(new Map<string, HostInstance>());

  const jumpTo = (id: string) => {
    scroll.current?.scrollTo({ y: offsets.current.get(id) ?? 0, animated: !reducedMotion });
    const heading = findNodeHandle(headings.current.get(id) ?? null);
    if (heading) AccessibilityInfo.setAccessibilityFocus(heading);
  };

  return (
    <ScreenBackground style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <ScreenHeader title={doc.title} />
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={!PICTURE_RUN}
        >
          <ThemedText type="small" themeColor="textSecondary">
            {t('legalDocument.updated', { date: doc.updated })}
          </ThemedText>
          {doc.intro.map((block, index) => (
            <Block key={`intro-${index}`} block={block} />
          ))}
          <View style={[styles.contents, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
              {t('legalDocument.contents')}
            </ThemedText>
            {doc.sections.map((section) => (
              <Pressable
                key={section.heading}
                accessibilityRole="link"
                onPress={() => jumpTo(sectionId(section.heading))}
                style={styles.contentsItem}
              >
                <ThemedText type="linkPrimary">{section.heading}</ThemedText>
              </Pressable>
            ))}
          </View>
          {doc.sections.map((section) => {
            const id = sectionId(section.heading);
            return (
              <View
                key={id}
                style={styles.section}
                onLayout={(event) => offsets.current.set(id, event.nativeEvent.layout.y)}
              >
                <ThemedText
                  ref={(node) => {
                    if (node) headings.current.set(id, node);
                    else headings.current.delete(id);
                  }}
                  type="subtitle"
                  accessibilityRole="header"
                >
                  {section.heading}
                </ThemedText>
                {section.blocks.map((block, index) => (
                  <Block key={`${id}-${index}`} block={block} />
                ))}
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.three, paddingBottom: Spacing.six, gap: Spacing.two },
  contents: {
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    marginTop: Spacing.two,
  },
  contentsItem: { minHeight: 44, justifyContent: 'center' },
  section: { gap: Spacing.two, marginTop: Spacing.two },
  list: { gap: Spacing.one },
  item: { flexDirection: 'row', gap: Spacing.two },
  itemText: { flex: 1 },
});
