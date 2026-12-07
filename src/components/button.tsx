import { Pressable, StyleSheet, Text } from 'react-native';

import { usePalette } from '@/hooks/use-palette';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', disabled = false }: ButtonProps) {
  const colors = usePalette();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => {
        const down = pressed && !disabled;
        if (disabled) {
          return [styles.button, { backgroundColor: colors.buttonDisabled, borderColor: colors.buttonDisabled }];
        }
        if (variant === 'primary') {
          const fill = down ? colors.buttonPressed : colors.button;
          return [styles.button, { backgroundColor: fill, borderColor: fill }];
        }
        if (variant === 'danger') {
          return [
            styles.button,
            {
              backgroundColor: down ? colors.buttonPressed : colors.card,
              borderColor: down ? colors.buttonPressed : colors.error,
            },
          ];
        }
        return [
          styles.button,
          {
            backgroundColor: down ? colors.buttonPressed : colors.card,
            borderColor: down ? colors.buttonPressed : colors.line,
          },
        ];
      }}>
      {({ pressed }) => {
        const down = pressed && !disabled;
        let color = colors.title;
        if (disabled) {
          color = colors.fieldHint;
        } else if (variant === 'primary' || down) {
          color = colors.background;
        } else if (variant === 'danger') {
          color = colors.error;
        }
        return <Text style={[styles.label, { color }]}>{label}</Text>;
      }}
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
