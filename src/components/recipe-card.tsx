import { Pressable, StyleSheet, Text, View } from 'react-native';

import { dishColor } from '@/constants/palette';
import { usePalette } from '@/hooks/use-palette';
import type { Recipe } from '@/lib/types';

type RecipeCardProps = {
  recipe: Recipe;
  tonightIndex: number | null;
  onOpen: () => void;
  onToggleTonight: () => void;
};

export function RecipeCard({ recipe, tonightIndex, onOpen, onToggleTonight }: RecipeCardProps) {
  const palette = usePalette();
  const added = tonightIndex != null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={({ pressed }) => [styles.card, { backgroundColor: palette.card, borderColor: palette.line, opacity: pressed ? 0.9 : 1 }]}>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: palette.text }]}>{recipe.title}</Text>
        <Text style={[styles.meta, { color: palette.muted }]}>
          {recipe.ingredients.length} ingredients · {recipe.steps.length} steps
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        onPress={onToggleTonight}
        style={[styles.toggle, { backgroundColor: added ? dishColor(tonightIndex) : palette.soft }]}>
        <Text style={[styles.toggleLabel, { color: added ? '#FFFFFF' : palette.text }]}>{added ? 'Tonight' : 'Add'}</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  copy: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  meta: {
    fontSize: 14,
  },
  toggle: {
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
});
