import { StyleSheet, Text, type TextProps } from 'react-native';

export function Wordmark({ style, ...props }: TextProps) {
  return (
    <Text {...props} style={[styles.name, style]}>
      <Text style={styles.blue}>Blue</Text>Citizen
    </Text>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: 'AfacadFlux_700Bold', fontSize: 31, color: '#144957', flexShrink: 1 },
  blue: { color: '#007f9d' },
});
