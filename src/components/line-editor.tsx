import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MissingAmountMark } from '@/components/missing-amount-mark';
import { usePalette } from '@/hooks/use-palette';
import { hasMeasurement } from '@/lib/plan';

type LineEditorProps = {
  lines: string[];
  onChange: (lines: string[]) => void;
  placeholder: string;
  addLabel: string;
  markMissingAmount?: boolean;
};

export function LineEditor({ lines, onChange, placeholder, addLabel, markMissingAmount = false }: LineEditorProps) {
  const colors = usePalette();
  const shown = lines.length > 0 ? lines : [''];

  function update(index: number, value: string) {
    const next = [...shown];
    next[index] = value;
    onChange(next);
  }

  function remove(index: number) {
    const next = shown.filter((_, itemIndex) => itemIndex !== index);
    onChange(next.length > 0 ? next : ['']);
  }

  return (
    <View style={styles.list}>
      {shown.map((line, index) => (
        <View key={`${index}-${shown.length}`} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <View style={styles.inputRow}>
            <TextInput
              multiline
              onChangeText={(value) => update(index, value)}
              placeholder={placeholder}
              placeholderTextColor={colors.fieldHint}
              style={[styles.input, { color: colors.fieldText }]}
              value={line}
            />
            {markMissingAmount && line.trim() && !hasMeasurement(line) ? <MissingAmountMark /> : null}
          </View>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => remove(index)}>
            <Text style={[styles.remove, { color: colors.fieldHint }]}>Remove</Text>
          </Pressable>
        </View>
      ))}
      <Pressable accessibilityRole="button" onPress={() => onChange([...shown, ''])} style={styles.add}>
        <Text style={[styles.addLabel, { color: colors.button }]}>{addLabel}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  row: {
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    minHeight: 28,
    padding: 0,
  },
  remove: {
    fontSize: 13,
    fontWeight: '700',
  },
  add: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  addLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
});
