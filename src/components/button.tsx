import { Pressable, StyleSheet, Text } from 'react-native';

import { usePalette } from '@/hooks/use-palette';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', disabled = false }: ButtonProps) {
  const palette = usePalette();
  const background =
    variant === 'primary' ? palette.accent : variant === 'danger' ? palette.soft : palette.card;
  const color = variant === 'primary' ? palette.accentText : variant === 'danger' ? palette.accent : palette.text;
  const border = variant === 'primary' ? palette.accent : palette.line;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.82 : 1 },
      ]}>
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: 18,
    borderWidth: 1.5,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  label: {
    fontSize: 17,
    fontWeight: '700',
  },
});
