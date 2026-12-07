import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { usePalette } from '@/hooks/use-palette';
import type { Recipe } from '@/lib/types';

type RecipeCardProps = {
  recipe: Recipe;
  onPress: () => void;
  onToggleStar?: () => void;
  onChangePhoto?: () => void;
  selected?: boolean;
};

export function RecipeCard({ recipe, onPress, onToggleStar, onChangePhoto, selected = false }: RecipeCardProps) {
  const colors = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: selected ? colors.buttonPressed : colors.line,
          opacity: pressed ? 0.9 : 1,
        },
      ]}>
      {onChangePhoto ? (
        <Pressable
          accessibilityLabel={recipe.photoUri ? 'Change photo' : 'Add photo'}
          accessibilityRole="button"
          onPress={onChangePhoto}
          style={[styles.photo, { backgroundColor: colors.background, borderColor: colors.line }]}>
          {recipe.photoUri ? (
            <Image contentFit="cover" source={{ uri: recipe.photoUri }} style={styles.image} />
          ) : (
            <Text style={[styles.photoLabel, { color: colors.fieldHint }]}>Photo</Text>
          )}
        </Pressable>
      ) : null}
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.title }]}>{recipe.title}</Text>
        <Text style={[styles.meta, { color: colors.body }]}>
          {recipe.ingredients.length} ingredients · {recipe.steps.length} steps
        </Text>
        {selected ? <Text style={[styles.selected, { color: colors.buttonPressed }]}>Selected</Text> : null}
      </View>
      {onToggleStar ? (
        <Pressable
          accessibilityLabel={recipe.starred ? 'Unstar recipe' : 'Star recipe'}
          accessibilityRole="button"
          hitSlop={8}
          onPress={onToggleStar}
          style={styles.star}>
          <Text style={[styles.starLabel, { color: recipe.starred ? colors.buttonPressed : colors.fieldHint }]}>
            {recipe.starred ? '★' : '☆'}
          </Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  photo: {
    width: 64,
    height: 64,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  photoLabel: {
    fontSize: 11,
    fontWeight: '700',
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
  selected: {
    fontSize: 13,
    fontWeight: '800',
  },
  star: {
    paddingHorizontal: 6,
  },
  starLabel: {
    fontSize: 28,
  },
});
