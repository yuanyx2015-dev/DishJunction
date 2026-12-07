import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { usePalette } from '@/hooks/use-palette';
import { open } from '@/lib/nav';

const LINES = [
  'Dinner, in sync.',
  'Two dishes can share one clock.',
  'Star the recipes you come back to.',
  'A screenshot can become a recipe.',
];

export function HomePanel() {
  const colors = usePalette();
  const [line, setLine] = useState(0);
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setLine((current) => (current + 1) % LINES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Text style={[styles.date, { color: colors.title }]}>{today}</Text>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => open('/profile')}>
          <Text style={[styles.profile, { color: colors.heading }]}>Profile</Text>
        </Pressable>
      </View>
      <Text style={[styles.line, { color: colors.body }]}>{LINES[line]}</Text>
      <View style={styles.logoRoom} />
      <Button label="Combine" onPress={() => open('/combine')} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  date: {
    flex: 1,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  profile: {
    fontSize: 16,
    fontWeight: '800',
    paddingTop: 8,
  },
  line: {
    fontSize: 18,
    lineHeight: 24,
    minHeight: 48,
  },
  logoRoom: {
    flex: 1,
  },
});
