import { StyleSheet, View, type ViewProps } from 'react-native';

export function ScreenBackground({ style, ...rest }: ViewProps) {
  return <View style={[styles.fill, style]} {...rest} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
