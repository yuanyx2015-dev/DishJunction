import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';

type BackBarProps = {
  title: string;
  onBack: () => void;
};

export function BackBar({ title, onBack }: BackBarProps) {
  const palette = usePalette();
  return (
    <View style={styles.row}>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={onBack} style={styles.back}>
        <Text style={[styles.backLabel, { color: palette.accent }]}>Back</Text>
      </Pressable>
      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 4,
  },
  back: {
    alignSelf: 'flex-start',
  },
  backLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
});
