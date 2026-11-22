import { StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';

export function SectionHeading({ title, detail }: { title: string; detail?: string }) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
      {detail ? <Text style={[styles.detail, { color: palette.muted }]}>{detail}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  detail: {
    fontSize: 15,
    lineHeight: 21,
  },
});
