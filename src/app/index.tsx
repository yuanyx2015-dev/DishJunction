import { Pressable, StyleSheet } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import { replace } from '@/lib/nav';

export default function LoginScreen() {
  const colors = usePalette();
  return (
    <Pressable
      accessibilityLabel="Continue"
      accessibilityRole="button"
      onPress={() => replace('/hub')}
      style={[styles.fill, { backgroundColor: colors.background }]}
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
