import { Text } from 'react-native';
import { useMemo, type ComponentProps } from 'react';

import { ThemedText } from '@/components/themed-text';
import { type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { splitLinks } from '@/lib/links';
import { openLink } from '@/lib/open-link';

type LinkifiedTextProps = Omit<ComponentProps<typeof ThemedText>, 'children'> & {
  text: string;
  linkColor?: ThemeColor;
  onLongPress?: () => void;
};

export function LinkifiedText({
  text,
  linkColor = 'info',
  onLongPress,
  ...rest
}: LinkifiedTextProps) {
  const theme = useTheme();
  const parts = useMemo(() => splitLinks(text), [text]);
  if (parts.length === 1 && !parts[0].url) return <ThemedText {...rest}>{text}</ThemedText>;
  return (
    <ThemedText {...rest}>
      {parts.map((part, index) =>
        part.url ? (
          <Text
            key={index}
            accessibilityRole="link"
            onPress={() => openLink(part.url!)}
            onLongPress={onLongPress}
            style={{ color: theme[linkColor], textDecorationLine: 'underline' }}
          >
            {part.text}
          </Text>
        ) : (
          part.text
        ),
      )}
    </ThemedText>
  );
}
